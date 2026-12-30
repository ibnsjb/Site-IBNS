-- Migration: ibns_holyrics_pbkdf2
-- Exige hash PBKDF2-SHA256 (100.000 iterações) na tabela public.ibns_holyrics_admin
-- Nota: ao aplicar em ambiente existente, atualizar antes o registro id='default' para o formato PBKDF2.

ALTER TABLE public.ibns_holyrics_admin
  DROP CONSTRAINT IF EXISTS ibns_holyrics_admin_secret_hash_check;

ALTER TABLE public.ibns_holyrics_admin
  ADD CONSTRAINT ibns_holyrics_admin_secret_hash_check
  CHECK (secret_hash ~ '^pbkdf2:100000:[a-f0-9]{32}:[a-f0-9]{64}$');
