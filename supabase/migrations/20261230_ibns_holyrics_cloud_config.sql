-- Migration: ibns_holyrics_cloud_config
-- Cria tabelas privadas para configuração multi-dispositivo do Holyrics (sem exposição ao anon/authenticated)
-- Acesso exclusivo via service_role dentro da Edge Function holyrics-relay

CREATE TABLE IF NOT EXISTS public.ibns_holyrics_profiles (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9-]{0,47}$'),
  label text NOT NULL CHECK (char_length(label) BETWEEN 1 AND 80),
  api_key text NOT NULL CHECK (char_length(api_key) BETWEEN 8 AND 256),
  token text NOT NULL CHECK (char_length(token) BETWEEN 4 AND 128),
  priority integer NOT NULL DEFAULT 10 CHECK (priority >= 0 AND priority <= 9999),
  enabled boolean NOT NULL DEFAULT true,
  last_status text CHECK (last_status IN ('online', 'offline', 'error') OR last_status IS NULL),
  last_version text,
  last_error text,
  last_checked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.ibns_holyrics_admin (
  id text PRIMARY KEY CHECK (id = 'default'),
  secret_hash text NOT NULL CHECK (secret_hash ~ '^[a-f0-9]{32}:[a-f0-9]{64}$'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.ibns_holyrics_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ibns_holyrics_admin ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.ibns_holyrics_profiles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.ibns_holyrics_admin FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.ibns_holyrics_profiles TO service_role;
GRANT ALL ON TABLE public.ibns_holyrics_admin TO service_role;
