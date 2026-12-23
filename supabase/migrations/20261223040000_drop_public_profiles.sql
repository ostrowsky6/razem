-- Widok public_profiles działał z uprawnieniami twórcy i omijał RLS (linter 0010, krytyczny).
-- W wersji 1 nic z niego nie korzysta. Imiona autorów w Społeczności zrobimy przy budowie tej funkcji
-- (np. kolumna z imieniem przy pytaniu albo funkcja dla zalogowanych).
drop view if exists public.public_profiles;
