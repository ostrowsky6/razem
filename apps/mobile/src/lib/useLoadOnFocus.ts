import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';

/**
 * Pobiera dane przy otwarciu ekranu i przy każdym powrocie na niego.
 * Samo useFocusEffect nie odpala się w przeglądarce na pierwszej zakładce, więc jest też zwykły efekt;
 * blokada 800 ms pilnuje, żeby jedno wejście nie wysłało dwóch zapytań.
 */
export function useLoadOnFocus(load: () => unknown) {
  const last = useRef(0);
  const run = useCallback(() => {
    if (Date.now() - last.current < 800) return;
    last.current = Date.now();
    load();
  }, [load]);
  // Nowe parametry (np. inny filtr) = pobierz od razu.
  useEffect(() => { last.current = 0; run(); }, [run]);
  useFocusEffect(run);
}
