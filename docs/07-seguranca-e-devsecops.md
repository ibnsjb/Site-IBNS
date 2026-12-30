# DOC-07 · Auditoria de Segurança & Laudo SEC-PASS

| Metadado | Detalhe |
| :--- | :--- |
| **Código** | DOC-07-DEVSECOPS |
| **Projeto** | Site IBNS |
| **Responsável** | Murilo (DevSecOps Specialist) |
| **Data** | 30/12/2026 |
| **Status** | `SEC-PASS` Aprovado · `9.5/10` (`APPROVED`, Sprint 4, Attempt 3/5) |

---

## 1. Verificações de Segurança Executadas
1. **Sanitização contra XSS**: Todas as interpolações dinâmicas (incluindo cards de perfis Holyrics na nuvem, preview e widget ao vivo) passam pela função sanitizadora `esc()`, convertendo `<`, `>`, `&`, `"` e `'` em entidades HTML seguras.
2. **Proteção de Credenciais (Sprint 4)**:
   - Eliminadas **100%** das constantes `DEFAULT_HOLYRICS_*` e `FALLBACK_HOLYRICS_*` do `index.html` público e removida gravação de chaves em `localStorage` (com limpeza automática de chaves legadas).
   - Credenciais dos PCs do Holyrics armazenadas em `public.ibns_holyrics_profiles` (Supabase `Orbit`) com **RLS ativado e `REVOKE ALL` para `PUBLIC`, `anon` e `authenticated`**; acesso restrito a `service_role` na Edge Function `holyrics-relay` v3.
   - Autenticação administrativa da nuvem (`X-IBNS-Admin-Key`, mín. 12 chars) armazenada como hash **PBKDF2-SHA256 (100.000 iterações)** com salt aleatório em `public.ibns_holyrics_admin` (forçado via `CHECK` SQL), validada com `timingSafeEqual`, fallback de env desativado após bootstrap no DB e rate-limit limitado (500 IPs, 10 falhas / 5 min) priorizando `cf-connecting-ip`/`x-real-ip`/último `x-forwarded-for`.
   - Whitelist estrita de ações (`PUBLIC_READ_ACTIONS` e `ADMIN_HOLYRICS_ACTIONS`), validação regex (`^[A-Za-z0-9]{1,64}$`), `profile_id` restrito a ADM (`401`) e validado (`400`), `POST` obrigatório em `send`/ADM (`405`), parse JSON estrito (`400`), cache limitado/canônico (50 entradas) e `502`/`500` sem vazamento de detalhes internos para clientes públicos.
   - Máscaras `3+3` (ou `••••` para `< 16` chars) na API `admin-config`.
   - Frontend endurecido: `esc()` escapa `'` e `renderPlaylistHolyrics()` valida `Number()` para `bpm` e `^https?://` para links.
   - Suíte `test/quality_gate.js` usa **hashes SHA-256** em vez de credenciais literais (`199/199 PASS`).
   - Chave ADM mantida apenas em `sessionStorage` enquanto a aba estiver aberta; botão `Bloquear` limpa imediatamente a sessão.
3. **Isolamento de Contas Vercel**:
   - Proibição estrita de utilizar a conta pessoal do Kinho (`kinhochmo2`). Uso exclusivo da conta oficial da IBNS vinculada ao GitHub da igreja.
4. **Notas de Higiene & Acompanhamento**:
   - O bloqueio visual do Painel (`0573`) permanece apenas como conveniência de navegação; nenhuma operação crítica do Holyrics confia nesse PIN client-side.
   - **Recomendação pós-publicação:** rotacionar as `api_key`/`token` nos dois PCs do Holyrics (pois estiveram expostas em commits anteriores antes da Sprint 4) e atualizar pelo novo painel ADM na nuvem.
   - `get_advisors(type: "security")` em `Orbit` retornou apenas `auth_leaked_password_protection` (WARN pré-existente no Auth global do projeto).

---

## 2. Emissão do Laudo
- **Laudo Oficial**: `SEC-PASS` emitido com 0 vulnerabilidades críticas, altas ou médias (Attempt 3/5: `9.5/10 APPROVED`; residuais não-bloqueantes: `reorder` ignorando ID inválido com `continue`, `CORS *` em leitura pública e rotação operacional pendente das chaves antigas nos 2 PCs do Holyrics).
