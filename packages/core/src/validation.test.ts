import assert from 'node:assert/strict';
import { test } from 'node:test';

import { normalizeNip, validateEmail, validateNip, validatePassword, validateSignUp, validateAccountDetails, emptyAccountDetails } from './validation.ts';

test('e-mail', () => {
  assert.equal(validateEmail('jan@firma.pl'), null);
  assert.ok(validateEmail(''));
  assert.ok(validateEmail('jan@firma'));
  assert.ok(validateEmail('jan firma@x.pl'));
});

test('hasło: min. 8 znaków, litera i cyfra', () => {
  assert.equal(validatePassword('dachowka9'), null);
  assert.ok(validatePassword('krotk1'));
  assert.ok(validatePassword('tylkolitery'));
  assert.ok(validatePassword('12345678'));
});

test('NIP: suma kontrolna i formaty', () => {
  assert.equal(validateNip('1234563218'), null);
  assert.equal(validateNip('PL 123-456-32-18'), null);
  assert.equal(normalizeNip('PL 123-456-32-18'), '1234563218');
  assert.ok(validateNip('1234563219'));
  assert.ok(validateNip('12345'));
  assert.ok(validateNip(''));
});

test('rejestracja firmy wymaga nazwy, NIP i zgody', () => {
  const base = { fullName: 'Jan Kowalski', email: 'jan@firma.pl', password: 'dachowka9', accountType: 'firma' as const, companyName: '', nip: '', acceptTerms: false, marketing: false };
  const e = validateSignUp(base);
  assert.ok(e.companyName && e.nip && e.acceptTerms);
  assert.deepEqual(validateSignUp({ ...base, companyName: 'Dach-Pol', nip: '1234563218', acceptTerms: true }), {});
  assert.deepEqual(validateSignUp({ ...base, accountType: 'prywatne', acceptTerms: true }), {});
});

test('dane adresowe są opcjonalne, ale poprawne', () => {
  assert.deepEqual(validateAccountDetails(emptyAccountDetails), {});
  assert.deepEqual(validateAccountDetails({ ...emptyAccountDetails, postalCode: '09-500', nip: '123-456-32-18', phone: '+48 600 100 200' }), {});
  const e = validateAccountDetails({ ...emptyAccountDetails, postalCode: '09500', nip: '1234563219' });
  assert.ok(e.postalCode && e.nip);
});

import { countdown, plural } from './conference.ts';
test('odliczanie do konferencji i odmiana', () => {
  const c = countdown('2027-01-28T15:00:00+01:00', Date.parse('2027-01-27T13:59:30+01:00'));
  assert.deepEqual(c, { days: 1, hours: 1, minutes: 0, seconds: 30 });
  assert.equal(countdown('2027-01-28T15:00:00+01:00', Date.parse('2027-01-28T16:00:00+01:00')), null);
  assert.equal(plural(1, 'dzień', 'dni', 'dni'), 'dzień');
  assert.equal(plural(22, 'godzina', 'godziny', 'godzin'), 'godziny');
  assert.equal(plural(12, 'godzina', 'godziny', 'godzin'), 'godzin');
});
