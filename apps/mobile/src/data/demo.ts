/** Dane demonstracyjne, dopóki projekt nie jest podłączony do Supabase. Te same co w prototypie. */
export const demoEvent = {
  title: 'Konferencja Budmat razem więcej',
  date: '[DATA WYDARZENIA]',
  venue: 'Hotel Test, Serock',
  agenda: [
    { time: '09:00', title: 'Rejestracja i kawa powitalna' },
    { time: '10:00', title: 'Otwarcie konferencji' },
    { time: '10:30', title: 'Nowości w ofercie Budmat' },
    { time: '12:00', title: 'Lunch' },
    { time: '13:00', title: 'Warsztaty dla wykonawców' },
    { time: '15:00', title: 'Program Razem więcej' },
  ],
};

export const demoProgram = {
  company: 'Firma Wykonawcza Kowalski',
  points: 1240,
  lastAward: 120,
  warranties: [
    { id: '1', product: 'Blachodachówka modułowa', doc: 'FV/12/2026/123', until: '05.12.2036', status: 'active' as const },
    { id: '2', product: 'System rynnowy', doc: 'FV/10/2026/087', until: '14.10.2031', status: 'active' as const },
    { id: '3', product: 'Panele elewacyjne', doc: 'FV/11/2026/101', until: null, status: 'pending' as const },
  ],
};

export const demoQuestions = [
  { id: 'q1', author: 'Tomasz K.', role: 'Klient detaliczny', ago: '15 min', body: 'Jaki minimalny spadek dachu jest potrzebny pod blachodachówkę modułową?', answers: [] as { author: string; role: string; body: string }[] },
  { id: 'q2', author: 'Marek W.', role: 'Klient detaliczny', ago: '2 godz.', body: 'Jak wykończyć dach przy kominie? Dodaję zdjęcia.', answers: [{ author: 'Piotr S.', role: 'Wykonawca', body: 'Przyda się obróbka kominowa. Wyślij zdjęcie z bliska, a doradzę dokładniej.' }] },
];
