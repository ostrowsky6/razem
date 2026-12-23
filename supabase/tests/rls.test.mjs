// Testy zasad dostępu (RLS) i przepływów w bazie, na Postgresie w pamięci (PGlite). Uruchom: npm run test:db
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
import { fileURLToPath } from 'url';
const root = fileURLToPath(new URL('../', import.meta.url));
const db = new PGlite();
const stub = `
create role anon nologin; create role authenticated nologin;
create schema auth; create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb default '{}', last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name,'/') $$;
grant usage on schema public, auth, storage to anon, authenticated;
-- jak w nowych projektach Supabase: brak automatycznych uprawnień, wszystko nadają migracje
create role service_role;
alter default privileges in schema public revoke execute on functions from public; `;
await db.exec(stub);
await db.exec(fs.readFileSync(root + 'migrations/20261223000000_init.sql','utf8'));
for (const f of fs.readdirSync(root + 'migrations').filter(f=>f.endsWith('.sql')).sort().slice(1)) await db.exec(fs.readFileSync(root + 'migrations/' + f,'utf8'));
await db.exec(fs.readFileSync(root + 'seed.sql','utf8'));
const U={admin:'00000000-0000-0000-0000-0000000000a1',dyr:'00000000-0000-0000-0000-0000000000d1',prac:'00000000-0000-0000-0000-0000000000b1',obcy:'00000000-0000-0000-0000-0000000000c1'};
for (const [k,id] of Object.entries(U)) await db.query(`insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)`,[id,k+'@test.pl',JSON.stringify({full_name:'Test '+k})]);
await db.exec(`insert into companies(id,name) values ('00000000-0000-0000-0000-00000000c0a1','Firma Kowalski'),('00000000-0000-0000-0000-00000000c0b2','Inna firma');
update profiles set role='admin' where id='${U.admin}';
update profiles set role='dyrektor', company_id='00000000-0000-0000-0000-00000000c0a1' where id='${U.dyr}';
update profiles set role='pracownik', company_id='00000000-0000-0000-0000-00000000c0a1', supervisor_id='${U.dyr}' where id='${U.prac}';
update profiles set role='wykonawca', company_id='00000000-0000-0000-0000-00000000c0b2' where id='${U.obcy}';`);
async function as(uid, sql, params=[]) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','${uid}',false);`);
  try { return await db.query(sql, params); } catch (e) { return { error: e.message }; } finally { await db.exec("reset role; select set_config('request.jwt.claim.sub','',false);"); }
}
let failed=0;
const ok=(name,cond)=>{ if(!cond) failed++; console.log((cond?'OK  ':'FAIL')+' '+name); };
let r=await as(U.prac,`insert into leave_requests(type,date_from,date_to,note) values('wypoczynkowy','2026-12-22','2026-12-22','Wyjazd') returning id, approver_id, status`);
ok('pracownik składa wniosek, przełożony ustawiony automatycznie', r.rows && r.rows[0].approver_id===U.dyr && r.rows[0].status==='pending');
const lid=r.rows[0].id;
r=await as(U.dyr,`select title from notifications`); ok('dyrektor dostaje powiadomienie o wniosku', r.rows?.some(x=>x.title==='Nowy wniosek urlopowy'));
r=await as(U.obcy,`select * from leave_requests`); ok('obcy nie widzi cudzych wniosków', r.rows?.length===0);
r=await as(U.prac,`update leave_requests set status='approved' where id=$1`,[lid]); ok('pracownik nie zatwierdzi sam sobie', !!r.error);
r=await as(U.dyr,`update leave_requests set status='rejected', decision_reason='Odbiór dachu' where id=$1 returning status, decided_by`,[lid]); ok('dyrektor odrzuca z powodem', r.rows?.[0]?.status==='rejected' && r.rows[0].decided_by===U.dyr);
r=await as(U.prac,`select title, body from notifications`); ok('pracownik dostaje powiadomienie z decyzją i powodem', r.rows?.some(x=>x.title.includes('odrzucony') && x.body.includes('Odbiór dachu')));
r=await as(U.dyr,`select count(*)::int n from notifications where title='Wniosek odrzucony'`); ok('dyrektor dostaje potwierdzenie decyzji', r.rows?.[0]?.n===1);
r=await as(U.dyr,`update leave_requests set status='approved' where id=$1`,[lid]); ok('decyzji nie można zmienić drugi raz', !!r.error);
r=await as(U.prac,`update profiles set role='admin' where id=$1`,[U.prac]); ok('użytkownik nie nada sobie roli admina', !!r.error);
r=await as(U.admin,`update profiles set status='blocked' where id=$1 returning status`,[U.obcy]); ok('admin blokuje użytkownika', r.rows?.[0]?.status==='blocked');
r=await as(U.obcy,`select * from companies`); ok('zablokowany nie widzi danych firm', r.rows?.length===0);
r=await as(U.prac,`select name from companies`); ok('pracownik widzi tylko swoją firmę', r.rows?.length===1 && r.rows[0].name==='Firma Kowalski');
r=await as(U.prac,`insert into questions(author_id,body) values($1,'Jaki spadek dachu?') returning id`,[U.prac]); ok('pracownik zadaje pytanie', !!r.rows?.length);
const qid=r.rows[0].id;
r=await as(U.prac,`insert into answers(question_id,author_id,body) values($1,$2,'Odpowiedź')`,[qid,U.prac]); ok('pracownik nie może odpowiadać (macierz uprawnień)', !!r.error);
r=await as(U.dyr,`insert into answers(question_id,author_id,body) values($1,$2,'Minimum 9 stopni') returning id`,[qid,U.dyr]); ok('dyrektor odpowiada', !!r.rows?.length);
r=await as(U.prac,`select title from notifications where title like 'Nowa odpowiedź%'`); ok('autor pytania dostaje powiadomienie o odpowiedzi', r.rows?.length===1);
await db.query(`delete from auth.users where id=$1`,[U.obcy]); r=await db.query(`select count(*)::int n from profiles where id=$1`,[U.obcy]); ok('usunięcie konta usuwa profil (kaskada)', r.rows[0].n===0);
r=await db.query(`select count(*)::int n from agenda_items`); ok('agenda konferencji 2027 (5 punktów)', r.rows[0].n===5);

// ---- wnioski o dołączenie do programu ----
const K='00000000-0000-0000-0000-0000000000e1', F='00000000-0000-0000-0000-0000000000f1';
await db.query(`insert into auth.users(id,email,raw_user_meta_data) values($1,'klient@test.pl',$2)`,[K,JSON.stringify({full_name:'Ewa Klient'})]);
await db.query(`insert into auth.users(id,email,raw_user_meta_data) values($1,'firma@test.pl',$2)`,[F,JSON.stringify({full_name:'Piotr Dach',account_type:'firma',company_name:'Dach-Pol',nip:'1234563218',marketing:true})]);
r=await db.query(`select status from program_applications where user_id=$1`,[F]); ok('rejestracja jako firma tworzy wniosek', r.rows[0]?.status==='pending');
r=await db.query(`select role::text from profiles where id=$1`,[F]); ok('firma przed zatwierdzeniem ma rolę klient', r.rows[0].role==='klient');
r=await db.query(`select marketing from consents where user_id=$1`,[F]); ok('zgoda marketingowa z formularza zapisana', r.rows[0].marketing===true);
r=await as(K,`select apply_to_program('Ewa Remonty','PL 123-456-32-18') id`); ok('klient składa wniosek (NIP normalizowany)', !!r.rows?.[0]?.id);
r=await as(K,`select apply_to_program('Druga','1234563218')`); ok('drugi otwarty wniosek odrzucony', !!r.error);
r=await as(U.prac,`select apply_to_program('X','1234563218')`); ok('członek firmy nie składa wniosku', !!r.error);
r=await as(K,`select * from program_applications`); ok('klient widzi tylko swój wniosek', r.rows?.length===1);
const appId=(await db.query(`select id from program_applications where user_id=$1`,[F])).rows[0].id;
r=await as(K,`select decide_program_application($1,true)`,[appId]); ok('nie-admin nie zatwierdza wniosków', !!r.error);
r=await as(U.admin,`select decide_program_application($1,true)`,[appId]); ok('admin zatwierdza wniosek', !r.error);
r=await db.query(`select p.role::text, c.name from profiles p join companies c on c.id=p.company_id where p.id=$1`,[F]); ok('po zatwierdzeniu: firma i rola Wykonawca', r.rows[0]?.role==='wykonawca' && r.rows[0]?.name==='Dach-Pol');
r=await as(F,`select title from notifications`); ok('firma dostaje powiadomienie o przyjęciu', r.rows?.some(x=>x.title.startsWith('Witamy')));
r=await as(U.admin,`select decide_program_application($1,false)`,[appId]); ok('decyzji nie można zmienić', !!r.error);

// ---------- zgody i konto recenzenta ----------
r=await as(F,`update consents set marketing=false where user_id=$1 returning marketing`,[F]); ok('użytkownik wycofuje własną zgodę marketingową', r.rows?.[0]?.marketing===false);
r=await as(F,`update consents set marketing=true where user_id=$1 returning 1`,[K]); ok('nie zmienia cudzej zgody', (r.rows?.length??0)===0);
const RV='00000000-0000-0000-0000-00000000f00d';
await db.query(`insert into auth.users(id,email,raw_user_meta_data) values($1,'recenzja@budmat.com',$2)`,[RV,JSON.stringify({full_name:'Recenzent'})]);
const {readFileSync}=await import('node:fs');
await db.exec(readFileSync(new URL('../review/review-account.sql', import.meta.url),'utf8'));
r=await as(RV,`select c.points, (select count(*)::int from warranties) w from companies c`); ok('konto recenzenta widzi firmę, punkty i gwarancje', r.rows?.[0]?.points===1240 && r.rows[0].w===3);
await db.exec(readFileSync(new URL('../review/review-account.sql', import.meta.url),'utf8'));
r=await as(RV,`select count(*)::int n from warranties`); ok('skrypt recenzenta można uruchomić ponownie', r.rows?.[0]?.n===3);

// ---------- porządki bezpieczeństwa ----------
await db.exec(`set role anon; select set_config('request.jwt.claim.sub','',false);`);
r=await db.query(`select apply_to_program('X','9876543210')`).catch(e=>({error:e.message})); ok('niezalogowany nie wywoła apply_to_program', !!r.error);
r=await db.query(`select count(*) from profiles`).catch(e=>({error:e.message})); ok('niezalogowany nie widzi profili', !!r.error || r.rows?.[0]?.count==0);
await db.exec('reset role');
r=await db.query(`select to_regclass('public.public_profiles') v`); ok('nie ma widoku omijającego RLS', r.rows[0].v===null);

// ---------- społeczność ----------
r=await as(K,`insert into questions(body, author_name, author_role) values('Jaki spadek dachu pod blachodachówkę?','Podszyty','admin') returning author_id, author_name, author_role::text`);
ok('klient zadaje pytanie, autor ustawiony przez bazę', r.rows?.[0]?.author_id===K && r.rows[0].author_name==='Ewa Klient' && r.rows[0].author_role==='klient');
const QID=(await db.query(`select id from questions where author_id=$1`,[K])).rows[0].id;
r=await as(K,`insert into answers(question_id, body) values($1,'Sam sobie odpowiem')`,[QID]); ok('klient nie odpowiada na pytania', !!r.error);
r=await as(F,`insert into answers(question_id, body) values($1,'Minimum 12 stopni.') returning author_role::text`,[QID]); ok('wykonawca odpowiada', r.rows?.[0]?.author_role==='wykonawca');
r=await as(F,`select q.id, (select count(*)::int from answers a where a.question_id=q.id) n from questions q where q.id=$1`,[QID]); ok('wszyscy zalogowani widzą pytanie z odpowiedzią', r.rows?.[0]?.n===1);
r=await db.query(`set role anon`); r=await db.query(`select count(*)::int n from questions`).catch(e=>({error:e.message})); await db.exec('reset role'); ok('niezalogowany nie czyta społeczności', !!r.error || r.rows?.[0]?.n===0);
await as(F,`insert into user_blocks(blocker_id, blocked_id) values($1,$2)`,[F,K]);
r=await as(F,`select count(*)::int n from questions where author_id=$1`,[K]); ok('zablokowany autor znika z listy blokującego', r.rows?.[0]?.n===0);
r=await as(U.prac,`insert into reports(reporter_id, question_id, reason) values($1,$2,'spam') returning id`,[U.prac,QID]); ok('zgłoszenie wpisu', !!r.rows?.[0]?.id);
r=await as(U.prac,`insert into reports(reporter_id, question_id, reason) values($1,$2,'spam')`,[U.prac,QID]); ok('drugie zgłoszenie tej samej osoby odrzucone', !!r.error);
r=await as(U.admin,`select count(*)::int n from notifications where title like 'Nowe zgłoszenie%'`); ok('admin dostaje powiadomienie o zgłoszeniu', r.rows?.[0]?.n>=1);
await as(U.dyr,`insert into reports(reporter_id, question_id, reason) values($1,$2,'offensive')`,[U.dyr,QID]);
await as(RV,`insert into reports(reporter_id, question_id, reason) values($1,$2,'other')`,[RV,QID]);
r=await as(U.dyr,`select count(*)::int n from questions where id=$1`,[QID]); ok('po 3 zgłoszeniach wpis ukryty', r.rows?.[0]?.n===0);
r=await as(K,`select is_hidden from questions where id=$1`,[QID]); ok('autor widzi swój ukryty wpis', r.rows?.[0]?.is_hidden===true);
r=await as(U.prac,`select count(*)::int n from reports`); ok('zgłaszający widzi tylko swoje zgłoszenia', r.rows?.[0]?.n===1);
r=await db.query(`set role anon`); r=await db.query(`select registration_url from events`).catch(e=>({error:e.message})); await db.exec('reset role'); ok('gość widzi adres zapisów na konferencję', !r.error);

await db.query(`insert into attachments(question_id, path, mime, size_bytes) values($1,$2,'image/jpeg',1000)`,[QID, K+'/a.jpg']);
await db.query(`delete from auth.users where id=$1`,[K]);
r=await db.query(`select author_name, author_id from questions where id=$1`,[QID]); ok('po usunięciu konta wpis zostaje bez imienia', r.rows[0]?.author_name==='Użytkownik usunięty' && r.rows[0].author_id===null);
r=await db.query(`select count(*)::int n from attachments where question_id=$1`,[QID]); ok('po usunięciu konta zdjęcia autora usunięte', r.rows[0].n===0);

// ---------- oddziały, karta, nagrody, zamówienia, reklamacje ----------
r=await db.query(`set role anon`); r=await db.query(`select count(*)::int n from branches`).catch(e=>({error:e.message})); await db.exec('reset role'); ok('gość widzi oddziały', r.rows?.[0]?.n===5);
r=await as(RV,`select member_code from companies`); ok('firma ma kod karty wykonawcy', /^BM\d{8}$/.test(r.rows?.[0]?.member_code ?? ''));
const RW=(await db.query(`insert into rewards(title, points_cost) values('Kurtka robocza',1000),('Wiertarka',5000) returning id`)).rows;
r=await as(RV,`select redeem_reward($1)`,[RW[1].id]); ok('za mało punktów: wymiana odrzucona', !!r.error);
r=await as(RV,`select redeem_reward($1) id`,[RW[0].id]); ok('wymiana nagrody', !!r.rows?.[0]?.id);
const RDM=r.rows?.[0]?.id;
r=await as(RV,`select points from companies`); ok('punkty odjęte (1240 → 240)', r.rows?.[0]?.points===240);
r=await as(RV,`select count(*)::int n from points_ledger where amount=-1000`); ok('wymiana w historii punktów', r.rows?.[0]?.n===1);
r=await as(F,`select count(*)::int n from reward_redemptions`); ok('inna firma nie widzi cudzych wymian', r.rows?.[0]?.n===0);
r=await as(RV,`select set_redemption_status($1,'rejected')`,[RDM]); ok('wykonawca nie zmienia statusu wymiany', !!r.error);
r=await as(U.admin,`select set_redemption_status($1,'rejected','Brak na stanie')`,[RDM]); ok('admin odrzuca wymianę', !r.error);
r=await as(RV,`select points from companies`); ok('odrzucenie zwraca punkty', r.rows?.[0]?.points===1240);
r=await as(RV,`update companies set points=99999 returning 1`); ok('firma nie dopisze sobie punktów', (r.rows?.length??0)===0 || !!r.error);
const RVC=(await db.query(`select company_id from profiles where id=$1`,[RV])).rows[0].company_id;
r=await as(RV,`insert into orders(company_id, number) values($1,'ZAM/1')`,[RVC]); ok('klient nie tworzy zamówień', !!r.error);
const OID=(await db.query(`insert into orders(company_id, number, summary) values($1,'ZAM/2026/12/001','Blachodachówka 120 m²') returning id`,[RVC])).rows[0].id;
await db.query(`update orders set status='shipping' where id=$1`,[OID]);
r=await as(RV,`select o.status::text s, (select count(*)::int from order_events e where e.order_id=o.id) n from orders o where o.number='ZAM/2026/12/001'`); ok('firma widzi zamówienie i historię statusów', r.rows?.[0]?.s==='shipping' && r.rows[0].n===2);
r=await as(RV,`select count(*)::int n from notifications where title like 'Zamówienie %'`); ok('zmiana statusu zamówienia powiadamia firmę', r.rows?.[0]?.n>=2);
r=await as(F,`select count(*)::int n from orders`); ok('inna firma nie widzi cudzych zamówień', r.rows?.[0]?.n===0);
r=await as(RV,`insert into complaints(user_id, product, description, order_id) values($1,'Rynna 125 mm','Pęknięte złączki w dostawie.',$2) returning id, company_id, status::text`,[RV,OID]);
ok('reklamacja zgłoszona, firma przypisana przez bazę', r.rows?.[0]?.company_id===RVC && r.rows[0].status==='new');
const CID=r.rows?.[0]?.id;
r=await as(RV,`insert into complaints(user_id, product, description, status) values($1,'X','Próbuję od razu uznać',$2)`,[RV,'accepted']); ok('nie można zgłosić od razu uznanej reklamacji', !!r.error);
r=await as(F,`select count(*)::int n from complaints`); ok('obcy nie widzą reklamacji', r.rows?.[0]?.n===0);
r=await as(RV,`update complaints set status='accepted' where id=$1 returning 1`,[CID]); ok('zgłaszający nie zmienia statusu reklamacji', (r.rows?.length??0)===0 || !!r.error);
await as(U.admin,`update complaints set status='in_review', response='Sprawdzamy dostawę' where id=$1`,[CID]);
r=await as(RV,`select count(*)::int n from notifications where title like 'Reklamacja:%'`); ok('zmiana statusu reklamacji powiadamia zgłaszającego', r.rows?.[0]?.n===1);
r=await as(F,`insert into complaint_files(complaint_id, path, mime, size_bytes) values($1,$2,'image/jpeg',100)`,[CID, F+'/x.jpg']); ok('nie dodasz zdjęcia do cudzej reklamacji', !!r.error);
r=await as(RV,`insert into warranties(company_id, submitted_by, product, document_no) values($1,$2,'Okno dachowe','FV/1') returning status::text`,[RVC,RV]); ok('wykonawca zgłasza gwarancję', r.rows?.[0]?.status==='pending');
r=await as(RV,`insert into warranties(company_id, submitted_by, product, document_no, status) values($1,$2,'X','FV/2','active')`,[RVC,RV]); ok('nie zgłosisz od razu aktywnej gwarancji', !!r.error);

r=await as(RV,`select count(*)::int n from orders where number like 'ZAM/2026/12/0__' and number<>'ZAM/2026/12/001'`); ok('konto recenzenta ma przykładowe zamówienia', r.rows?.[0]?.n===2);
r=await as(RV,`select count(*)::int n from rewards`); ok('katalog nagród widoczny dla zalogowanych', r.rows?.[0]?.n>=3);

// dane adresowe konta
r=await as(RV,`insert into account_details(user_id, street, postal_code, city, nip) values($1,'ul. Leśna 4','09-500','Gostynin','7740015083')`,[RV]); ok('użytkownik zapisuje swój adres i NIP', !r.error);
r=await as(RV,`insert into account_details(user_id, city) values($1,'Płock')`,[F]); ok('nie zapiszesz adresu za kogoś innego', !!r.error);
r=await as(F,`select count(*)::int n from account_details`); ok('obcy nie widzą cudzego adresu', r.rows?.[0]?.n===0);
r=await as(RV,`update account_details set nip='123' where user_id=$1`,[RV]); ok('baza odrzuca błędny NIP', !!r.error);
r=await as(RV,`update account_details set postal_code='09500' where user_id=$1`,[RV]); ok('baza odrzuca błędny kod pocztowy', !!r.error);
r=await as(U.admin,`select count(*)::int n from account_details`); ok('administrator widzi dane adresowe', r.rows?.[0]?.n===1);
r=await as(null,`select count(*)::int n from account_details`); ok('bez logowania brak dostępu do adresów', !!r.error || r.rows?.[0]?.n===0);

// panel administratora
r=await as(RV,`select * from admin_users()`); ok('wykonawca nie widzi listy kont', !!r.error);
r=await as(U.admin,`select email, company_name from admin_users() where id=$1`,[RV]); ok('admin widzi konta z e-mailem i firmą', !!r.rows?.[0]?.email && r.rows[0].company_name==='Firma testowa recenzji');
r=await as(RV,`select admin_add_points($1,500,'Faktura FV/1')`,[RVC]); ok('wykonawca nie dopisze sobie punktów funkcją admina', !!r.error);
const before=(await db.query(`select points from companies where id=$1`,[RVC])).rows[0].points;
r=await as(U.admin,`select admin_add_points($1,500,'Faktura FV/9/2026')`,[RVC]); ok('admin dopisuje punkty', r.rows?.[0]?.admin_add_points===before+500);
r=await as(U.admin,`select admin_add_points($1,-99999999,'Za dużo')`,[RVC]); ok('nie można zejść poniżej zera', !!r.error);
r=await as(RV,`select count(*)::int n from notifications where title='Dopisaliśmy 500 pkt'`); ok('firma dostaje powiadomienie o punktach', r.rows?.[0]?.n===1);
r=await as(U.admin,`select count(*)::int n from notifications where title='Nowa gwarancja do weryfikacji'`); ok('admin dostaje powiadomienie o nowej gwarancji', r.rows?.[0]?.n>=1);
const WID=(await db.query(`select id from warranties where product='Okno dachowe'`)).rows[0].id;
r=await as(RV,`select decide_warranty($1,true,'2036-01-01')`,[WID]); ok('wykonawca nie zatwierdzi swojej gwarancji', !!r.error);
r=await as(U.admin,`select decide_warranty($1,true,null)`,[WID]); ok('zatwierdzenie wymaga daty ważności', !!r.error);
const pts=(await db.query(`select points from companies where id=$1`,[RVC])).rows[0].points;
r=await as(U.admin,`select decide_warranty($1,true,'2036-01-01','Faktura zgodna',100)`,[WID]); ok('admin zatwierdza gwarancję z punktami', !r.error);
r=await as(RV,`select status::text s, valid_until::text v from warranties where id=$1`,[WID]); ok('gwarancja aktywna z datą', r.rows?.[0]?.s==='active' && r.rows[0].v==='2036-01-01');
r=await as(RV,`select points from companies`); ok('punkty za gwarancję dopisane', r.rows?.[0]?.points===pts+100);
r=await as(RV,`select count(*)::int n from notifications where title='Gwarancja zatwierdzona'`); ok('zgłaszający dostaje powiadomienie o gwarancji', r.rows?.[0]?.n===1);
r=await as(U.admin,`select decide_warranty($1,false,null,'x')`,[WID]); ok('rozpatrzonej gwarancji nie zmienisz drugi raz', !!r.error);
r=await as(RV,`select redeem_reward(id) from rewards order by points_cost limit 1`); const RD2=(await db.query(`select id from reward_redemptions where status='pending' order by created_at desc limit 1`)).rows[0]?.id;
r=await as(U.admin,`select set_redemption_status($1,'approved','Odbiór w oddziale Gostynin')`,[RD2]); ok('admin oznacza nagrodę jako gotową', !r.error);
r=await as(RV,`select count(*)::int n from notifications where title='Nagroda gotowa do odbioru'`); ok('wykonawca dostaje „Nagroda gotowa do odbioru”', r.rows?.[0]?.n===1);

// zatwierdzenie własnego wniosku nie odbiera roli admina
await db.query(`insert into program_applications(user_id, company_name, nip) values($1,'Budmat','7740015083')`,[U.admin]);
const AAP=(await db.query(`select id from program_applications where user_id=$1 and status='pending'`,[U.admin])).rows[0].id;
r=await as(U.admin,`select decide_program_application($1,true)`,[AAP]); ok('admin zatwierdza własny wniosek', !r.error);
r=await db.query(`select role::text r, company_id from profiles where id=$1`,[U.admin]); ok('admin zostaje adminem po zatwierdzeniu i ma firmę', r.rows[0].r==='admin' && !!r.rows[0].company_id);
r=await as(U.admin,`select count(*)::int n from admin_users()`); ok('panel dalej działa po dołączeniu admina do firmy', r.rows?.[0]?.n>=1);

if (failed) { console.error(`\n${failed} test(ów) nie przeszło`); process.exit(1); } else console.log('\nWszystkie testy bazy przeszły.');
