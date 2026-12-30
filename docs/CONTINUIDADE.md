# CONTINUIDADE - Site IBNS

> Arquivo vivo de retomada de contexto entre sessões, chats e especialistas da `/squad`.
> Última atualização: 2026-12-30 | Sprint ativa: **Sprint 4 (Configuração Holyrics na Nuvem & Segurança)** | Branch: `dev` -> `main` (pós-Quality Gate)

---

## 1. Estado Atual do Projeto
- **Produção:** `https://ibnsjb.github.io/Site-IBNS/` (GitHub Pages `ibnsjb/Site-IBNS`, `main` publicada; backend Supabase + `holyrics-relay` v3 **LIVE**)
- **Backend Live:** Supabase `Orbit` (`ubfpofubcgzdotbyzjaz`, `sa-east-1`), Edge Function `holyrics-relay` **v3** (`ACTIVE`, `verify_jwt: false` com whitelist read-only e autenticação própria `X-IBNS-Admin-Key`)
- **Banco de Dados:**
  - `Firebase RTDB`: `https://siteibns-default-rtdb.firebaseio.com` (`ibns/eventos`, `ibns/checklist`, `ibns/sheets_config`)
  - `Supabase Orbit (PostgreSQL)`:
    - `public.ibns_holyrics_profiles` (RLS ON, 0 políticas `anon`/`authenticated`, acesso exclusivo `service_role`)
    - `public.ibns_holyrics_admin` (RLS ON, hash PBKDF2-SHA256 100.000 iterações com salt aleatório da Chave ADM da Nuvem, reforçado por `CHECK` SQL)
- **Perfis Holyrics Cadastrados na Nuvem (mascarados):**
  - `#1` `oficial-igreja` (`Oficial Igreja`) - prioridade 1
  - `#2` `backup-notebook` (`Backup / Notebook`) - prioridade 2

## 2. O Que Foi Entregue na Sprint 4 (2026-12-30)
1. **Sincronia multi-dispositivo real:** configuração dos PCs do Holyrics movida do `localStorage` local para o Supabase `Orbit` (`public.ibns_holyrics_profiles`). Alterações feitas no Painel ADM refletem instantaneamente em qualquer celular, tablet ou PC.
2. **Eliminação total de segredos no frontend:** removidas `DEFAULT_HOLYRICS_*` e `FALLBACK_HOLYRICS_*` do `index.html`, além de limpeza automática de chaves legadas no `localStorage`.
3. **Edge Function `holyrics-relay` v3 endurecida (`SEC-PASS` · `9.5/10` Attempt 3/5):**
   - Leitura pública (whitelist estrita de 6 ações read-only) sem exigir credenciais do navegador + cache limitado/canônico (`4s`, cap 50) + timeout (`8s`) + failover automático (`#1 -> #2`).
   - `profile_id` validado por `PROFILE_ID_RE` (`400`) e restrito a chamadas ADM (`401` se público).
   - Escrita e gestão de perfis protegidas por `X-IBNS-Admin-Key` (PBKDF2-SHA256 100.000 iterações + `timingSafeEqual` + fallback de `IBNS_ADMIN_SECRET` desativado após bootstrap no DB + mínimo de 12 chars + rate-limit limitado a 500 IPs priorizando `cf-connecting-ip`/`x-real-ip`/último `x-forwarded-for`).
   - Sanitização estrita de `type` (`request`|`send`), `action` (`^[A-Za-z0-9]{1,64}$`), JSON parse estrito (`400`), `POST` obrigatório para `send`/ADM (`405`), `reorder` limitado a 50 IDs, `502` sem `attempts` público e `500` genérico.
   - `GET/POST ?mode=admin-config` suporta `upsert` (sem fallback silencioso de ID inválido), `test_all`, `reorder`, `delete` e `rotate_admin_key`, devolvendo apenas máscaras `3+3` (ou `••••` para `< 16` chars).
   - Frontend endurecido: `esc()` escapa `'`, `renderPlaylistHolyrics()` valida `Number()` para `bpm` e `^https?://` para links.
   - QA: **199/199 PASS** (`test/quality_gate.js`, usando hashes SHA-256 em vez de literais proibidos) + **14/14 smoke-tests ao vivo**.
4. **UX do Painel ADM e Widget Ao Vivo:**
   - Nova interface em `Holyrics Online` com desbloqueio por Chave ADM (`sessionStorage`), cards de perfis com status Online/Offline/versão, reordenação de prioridade, toggle Pausar/Ativar, edição sem precisar redigitar chaves e rotação da Chave ADM.
   - No `Modo Equipe`, quando todos os PCs estiverem offline, o widget exibe claramente `Holyrics Offline` em vez de desaparecer silenciosamente.

## 3. Pendências / Próximos Passos Recomendados
- [ ] Rotacionar as chaves `api_key`/`token` nos dois PCs do Holyrics (Oficial Igreja e Backup) e atualizar direto pelo novo painel ADM na nuvem, pois as chaves antigas estiveram expostas no histórico anterior do repositório público.
- [ ] Avaliar (opcional, Fase 2) mover o PIN visual do painel (`0573`) para autenticação server-side ou Supabase Auth caso queiram proteger também a edição de eventos no Firebase.
- [ ] Habilitar `Leaked Password Protection` no Auth do Supabase `Orbit` (alerta WARN pré-existente no `get_advisors`).

## 4. Arquivos-Chave
- Frontend: `projetos/Site-IBNS/index.html`
- Migration SQL: `projetos/Site-IBNS/supabase/migrations/20261230_ibns_holyrics_cloud_config.sql` e `20261230_ibns_holyrics_pbkdf2.sql`
- Edge Function: `projetos/Site-IBNS/supabase/functions/holyrics-relay/index.ts`
- Quality Gate: `projetos/Site-IBNS/test/quality_gate.js`
- Plano da Squad: `projetos/Site-IBNS/.squad/plan.md`
- Aprendizados da Squad: `projetos/Site-IBNS/.squad/learnings.md`
