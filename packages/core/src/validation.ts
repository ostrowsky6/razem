/** Walidacja formularzy konta. Komunikaty po polsku, gotowe do pokazania pod polem. */

export type FieldError = string | null;

export function validateEmail(value: string): FieldError {
  const v = value.trim();
  if (!v) return 'Podaj adres e-mail.';
  if (v.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'To nie wygląda na poprawny adres e-mail.';
  return null;
}

export const PASSWORD_MIN = 8;

export function validatePassword(value: string): FieldError {
  if (!value) return 'Podaj hasło.';
  if (value.length < PASSWORD_MIN) return `Hasło musi mieć co najmniej ${PASSWORD_MIN} znaków.`;
  if (!/[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]/.test(value) || !/\d/.test(value)) return 'Hasło musi zawierać literę i cyfrę.';
  return null;
}

export function validateFullName(value: string): FieldError {
  const v = value.trim();
  if (v.length < 2) return 'Podaj imię i nazwisko.';
  if (v.length > 120) return 'Imię i nazwisko jest za długie.';
  return null;
}

/** Usuwa spacje, kreski i prefiks PL. */
export function normalizeNip(value: string): string {
  return value.replace(/^PL/i, '').replace(/[\s-]/g, '');
}

/** NIP: 10 cyfr i poprawna suma kontrolna (wagi 6,5,7,2,3,4,5,6,7). */
export function validateNip(value: string): FieldError {
  const n = normalizeNip(value);
  if (!n) return 'Podaj NIP firmy.';
  if (!/^\d{10}$/.test(n)) return 'NIP ma 10 cyfr.';
  const w = [6, 5, 7, 2, 3, 4, 5, 6, 7];
  const sum = w.reduce((s, x, i) => s + x * Number(n[i]), 0);
  if (sum % 11 === 10 || sum % 11 !== Number(n[9])) return 'Ten NIP jest niepoprawny. Sprawdź cyfry.';
  return null;
}

export function validateCompanyName(value: string): FieldError {
  const v = value.trim();
  if (v.length < 2) return 'Podaj nazwę firmy.';
  if (v.length > 200) return 'Nazwa firmy jest za długa.';
  return null;
}

export type AccountType = 'firma' | 'prywatne';

export type SignUpInput = {
  fullName: string;
  email: string;
  password: string;
  accountType: AccountType;
  companyName: string;
  nip: string;
  acceptTerms: boolean;
  marketing: boolean;
};

export type SignUpErrors = Partial<Record<keyof SignUpInput, string>>;

export function validateSignUp(i: SignUpInput): SignUpErrors {
  const e: SignUpErrors = {};
  const put = (k: keyof SignUpInput, v: FieldError) => {
    if (v) e[k] = v;
  };
  put('fullName', validateFullName(i.fullName));
  put('email', validateEmail(i.email));
  put('password', validatePassword(i.password));
  if (i.accountType === 'firma') {
    put('companyName', validateCompanyName(i.companyName));
    put('nip', validateNip(i.nip));
  }
  if (!i.acceptTerms) e.acceptTerms = 'Zaakceptuj regulamin i politykę prywatności.';
  return e;
}

/** Dane adresowe konta (wszystkie pola opcjonalne). Te same reguły sprawdza baza (account_details). */
export type AccountDetails = { phone: string; street: string; postalCode: string; city: string; invoiceName: string; nip: string };
export const emptyAccountDetails: AccountDetails = { phone: '', street: '', postalCode: '', city: '', invoiceName: '', nip: '' };
export function validateAccountDetails(d: AccountDetails): Partial<Record<keyof AccountDetails, string>> {
  const e: Partial<Record<keyof AccountDetails, string>> = {};
  if (d.phone.trim() && !/^\+?[0-9 ]{9,16}$/.test(d.phone.trim())) e.phone = 'Wpisz numer telefonu, np. 600 100 200.';
  if (d.street.trim() && d.street.trim().length < 2) e.street = 'Wpisz ulicę i numer.';
  if (d.postalCode.trim() && !/^[0-9]{2}-[0-9]{3}$/.test(d.postalCode.trim())) e.postalCode = 'Kod pocztowy w formacie 00-000.';
  if (d.city.trim() && d.city.trim().length < 2) e.city = 'Wpisz miejscowość.';
  if (d.invoiceName.trim() && d.invoiceName.trim().length < 2) e.invoiceName = 'Wpisz nazwę do faktury.';
  if (normalizeNip(d.nip)) {
    const ne = validateNip(d.nip);
    if (ne) e.nip = ne;
  }
  return e;
}
