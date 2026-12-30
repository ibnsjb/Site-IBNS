# Aprendizados da Squad · Site IBNS

> **Camada**: Específica do Projeto (`projetos/Site-IBNS/.squad/learnings.md`)
> **Última atualização**: 2026-12-30 (Sprint 4 - Attempt 3/5 `9.5/10 APPROVED` / `SEC-PASS`)

## O que Funcionou (Padrões Vencedores)
- **Centralização no Supabase + Edge Function relay (`holyrics-relay` v3):** separar leituras públicas (whitelist estrita de 6 ações read-only) de comandos ADM (`X-IBNS-Admin-Key`) permitiu sincronia multi-dispositivo imediata sem expor `api_key`/`token` no navegador.
- **PBKDF2-SHA256 (100k iterações) com `CHECK` SQL:** validar o formato do hash tanto na Edge Function quanto no banco (`^pbkdf2:100000:[a-f0-9]{32}:[a-f0-9]{64}$`) impede gravação acidental de hashes fracos.
- **Failover transparente + cache curto limitado/canônico:** cache de `4s` com cap de 50 entradas e chave JSON canonizada recursivamente mantém o telão ao vivo ágil sem sobrecarregar a API do Holyrics.
- **Testes negativos de vazamento por SHA-256:** validar ausência de credenciais antigas em `index.html` usando hashes SHA-256 + regex de atribuições protege contra regressão sem re-expor os segredos reais no repositório.
- **Ciclo de auditoria independente read-only (`1/5` -> `3/5`):** capturou achados reais de cripto, cache, info disclosure e segredos em testes antes do merge para `main`.

## O que Não Funcionou (Falhas, Armadilhas & Regras de Prevenção)
- **Attempt 1/5 (`8.6/10`) - `maskSecret()` sobrepondo chaves curtas e `IBNS_ADMIN_SECRET` ativo após bootstrap:**
  - *Prevenção:* mascarar `< 16` chars como `"••••"` e `>= 16` como `3+3`; desativar fallback de variável de ambiente assim que o registro `default` existir no banco.
- **Attempt 1/5 - `X-Forwarded-For[0]`, `Map` em memória sem cap e `502` com `attempts` público:**
  - *Prevenção:* priorizar `cf-connecting-ip`/`x-real-ip`/último IP do `x-forwarded-for`, limitar mapas de cache/rate-limit com expiração + eviction e omitir detalhes internos (`attempts`, `err.message`) para clientes públicos.
- **Attempt 2/5 (`8.8/10`) - Credenciais literais dentro de assertions negativas em `test/quality_gate.js`:**
  - *Causa raiz:* usar `assert(!content.includes('<SEGREDO_LITERAL>'))` re-expôs 4 credenciais no próprio arquivo de teste e passou despercebido por causa do `--exclude="quality_gate.js"` no grep local.
  - *Prevenção:* **nunca** incluir segredos literais em testes (nem em assertions negativas) e **nunca** excluir `test/` de varreduras de segredos antes do merge.
- **Regex ampla demais em `test/quality_gate.js` (`apiKey`):** deu falso positivo no `firebaseConfig.apiKey` público; usar `/\b(api_key|token)\s*[:=]/` para focar em credenciais privadas do Holyrics.
