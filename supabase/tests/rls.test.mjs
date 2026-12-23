// Testy zasad dostępu (RLS) i przepływów w bazie, na Postgresie w pamięci (PGlite). Uruchom: npm run test:db
import { PGlite } from '@electric-sql/pglite';
import fs from 'fs';
import { fileURLToPath } from 'url';
const root = fileURLToPath(new URL('../', import.meta.url));
const db = new PGlite();
const stub = `
create role anon nologin; create role authenticated nologin;
create schema auth; create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true),'')::uuid $$;
create schema storage; create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid default gen_random_uuid(), bucket_id text, name text);
alter table storage.objects enable row level security;
create function storage.foldername(name text) returns text[] language sql as $$ select string_to_array(name,'/') $$;
grant usage on schema public, auth, storage to authenticated; `;
await db.exec(stub);
await db.exec(fs.readFileSync(root + 'migrations/20261223000000_init.sql','utf8'));
await db.exec(fs.readFileSync(root + 'seed.sql','utf8'));
await db.exec(`grant select,insert,update,delete on all tables in schema public to authenticated; grant usage on all sequences in schema public to authenticated;`);
const U={admin:'00000000-0000-0000-0000-0000000000a1',dyr:'00000000-0000-0000-0000-0000000000d1',prac:'00000000-0000-0000-0000-0000000000b1',obcy:'00000000-0000-0000-0000-0000000000c1'};
for (const [k,id] of Object.entries(U)) await db.query(`insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)`,[id,k+'@test.pl',JSON.stringify({full_name:'Test '+k})]);
await db.exec(`insert into companies(id,name) values ('00000000-0000-0000-0000-00000000c0a1','Firma Kowalski'),('00000000-0000-0000-0000-00000000c0b2','Inna firma');
update profiles set role='admin' where id='${U.admin}';
update profiles set role='dyrektor', company_id='00000000-0000-0000-0000-00000000c0a1' where id='${U.dyr}';
update profiles set role='pracownik', company_id='00000000-0000-0000-0000-00000000c0a1', supervisor_id='${U.dyr}' where id='${U.prac}';
update profiles set role='wykonawca', company_id='00000000-0000-0000-0000-00000000c0b2' where id='${U.obcy}';`);
async function as(uid, sql, params=[]) {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub','${uid}',false);`);
  try { return await db.query(sql, params); } catch (e) { return { error: e.message }; } finally { await db.exec('reset role'); }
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
r=await db.query(`select count(*)::int n from agenda_items`); ok('seed: agenda konferencji', r.rows[0].n===6);

if (failed) { console.error(`\n${failed} test(ów) nie przeszło`); process.exit(1); } else console.log('\nWszystkie testy bazy przeszły.');
