# DOC-00 · Índice Geral Corporativo & Matriz de Rastreabilidade

| Metadado | Detalhe |
| :--- | :--- |
| **Código** | DOC-00-INDEX |
| **Projeto** | Site IBNS (Liturgia, Escalas e Painel Operacional) |
| **Repositório** | `ibnsjb/Site-IBNS` |
| **Branch Ativa** | `dev` (desenvolvimento) / `main` (produção homologada) |
| **Autor Primário** | Rodrigo (Tech Lead) |
| **Status do Gate** | `QA-PASS` (199/199) · `SEC-PASS` · `9.5/10 APPROVED` (Sprint 4, Attempt 3/5) |
| **Data de Emissão** | 30/12/2026 |

---

## 1. Sumário Executivo & Navegação dos Cadernos Técnicos
1. [DOC-00 · Índice Geral Corporativo & Rastreabilidade](file:///Users/os_kinhos/Library/CloudStorage/GoogleDrive-kinhochmo@gmail.com/Outros%20computadores/Meu%20computador/Documents/Obsidian/Kinho_brain/projetos/Site-IBNS/docs/00-indice-geral.md)
2. [DOC-01 · Especificação de Produto & Negócio](file:///Users/os_kinhos/Library/CloudStorage/GoogleDrive-kinhochmo@gmail.com/Outros%20computadores/Meu%20computador/Documents/Obsidian/Kinho_brain/projetos/Site-IBNS/docs/01-produto-e-funcional.md)
3. [DOC-02 · Design System, Apple HIG & Design Studio AI](file:///Users/os_kinhos/Library/CloudStorage/GoogleDrive-kinhochmo@gmail.com/Outros%20computadores/Meu%20computador/Documents/Obsidian/Kinho_brain/projetos/Site-IBNS/docs/02-design-system-ui-ux.md)
4. [DOC-03 · Arquitetura SPA & Engenharia de Frontend](file:///Users/os_kinhos/Library/CloudStorage/GoogleDrive-kinhochmo@gmail.com/Outros%20computadores/Meu%20computador/Documents/Obsidian/Kinho_brain/projetos/Site-IBNS/docs/03-arquitetura-e-engenharia.md)
5. [DOC-04 · Integrações em Tempo Real (Firebase, Sheets & Holyrics)](file:///Users/os_kinhos/Library/CloudStorage/GoogleDrive-kinhochmo@gmail.com/Outros%20computadores/Meu%20computador/Documents/Obsidian/Kinho_brain/projetos/Site-IBNS/docs/04-backend-apis-e-integracao.md)
6. [DOC-05 · Persistência, Modelagem & Transição Supabase](file:///Users/os_kinhos/Library/CloudStorage/GoogleDrive-kinhochmo@gmail.com/Outros%20computadores/Meu%20computador/Documents/Obsidian/Kinho_brain/projetos/Site-IBNS/docs/05-banco-de-dados-e-persistencia.md)
7. [DOC-06 · Matriz de Qualidade & Testes QA-PASS](file:///Users/os_kinhos/Library/CloudStorage/GoogleDrive-kinhochmo@gmail.com/Outros%20computadores/Meu%20computador/Documents/Obsidian/Kinho_brain/projetos/Site-IBNS/docs/06-qualidade-e-testes-qa.md)
8. [DOC-07 · Auditoria de Segurança & SEC-PASS](file:///Users/os_kinhos/Library/CloudStorage/GoogleDrive-kinhochmo@gmail.com/Outros%20computadores/Meu%20computador/Documents/Obsidian/Kinho_brain/projetos/Site-IBNS/docs/07-seguranca-e-devsecops.md)
9. [DOC-08 · Resiliência, SRE & Publicação](file:///Users/os_kinhos/Library/CloudStorage/GoogleDrive-kinhochmo@gmail.com/Outros%20computadores/Meu%20computador/Documents/Obsidian/Kinho_brain/projetos/Site-IBNS/docs/08-operacao-sre-e-resiliencia.md)
10. [CONTINUIDADE · Estado Vivo & Retomada entre Sessões](file:///Users/os_kinhos/Library/CloudStorage/GoogleDrive-kinhochmo@gmail.com/Outros%20computadores/Meu%20computador/Documents/Obsidian/Kinho_brain/projetos/Site-IBNS/docs/CONTINUIDADE.md)

---

## 2. Matriz de Rastreabilidade (Requisitos vs Componentes vs Testes)

| Requisito | Descrição | Módulo / Componente | Caderno | Teste QA |
| :--- | :--- | :--- | :--- | :--- |
| **RF-01** | Visualização do Run Sheet do culto com contagem regressiva | `renderCulto()`, Hero Card, Barra de Progresso | DOC-01, DOC-02 | `test_culto_view` |
| **RF-02** | Checklist de momentos do culto em tempo real multi-dispositivo | `toggleCheck()`, Firebase `ibns/checklist` | DOC-03, DOC-04 | `test_checklist_sync` |
| **RF-03** | Reordenação arrastável de momentos litúrgicos | Drag-and-drop Desktop/Touch, `saveCultoOrder()` | DOC-02, DOC-03 | `test_drag_and_drop` |
| **RF-04** | Visualização de escalas por ministério com busca e avatares | `renderEscala()`, Chips de Ministério | DOC-01, DOC-02 | `test_escala_view` |
| **RF-05** | Painel Admin protegido com PIN/Senha estilo Apple | `checkSenha()`, Overlay de Desbloqueio | DOC-01, DOC-07 | `test_admin_auth` |
| **RF-06** | Gestão de eventos (Criação, Edição, Exclusão de cultos) | `salvarEvento()`, `editarEvento()`, `deletarEvento()` | DOC-03, DOC-05 | `test_eventos_crud` |
| **RF-07** | Importação de Google Sheets e JSON com log estruturado | `saveAndLoadSheets()`, `importJSON()` | DOC-04 | `test_sheets_import` |
| **RF-08** | Holyrics Ao Vivo global e expansão de letra com cópia rápida | `atualizarHolyricsAoVivo()`, `toggleHolyricsExpand()` | DOC-01, DOC-04 | `test_holyrics_live` |
| **RF-09** | Envio Universal ao Holyrics do telão pelo celular/PC | `enviarOrdemParaHolyrics()`, `enviarEventoParaHolyrics()` | DOC-01, DOC-04 | `test_holyrics_send` |
| **RF-10** | Filtros de Ano/Mês e calendário com mês em 3 dígitos | `renderEventList()`, `getMesAbreviado()` | DOC-01, DOC-02 | `test_admin_filters` |
| **RF-11** | Padronização de 2 linhas por slide e tags canônicas de cores | `formatarLetraDuasLinhas()`, `mapearDescricaoSlide()` | DOC-04 | `test_slide_formatting` |
| **RNF-01** | Interface responsiva mobile-first com Safe-Areas Apple HIG | Tailwind CSS, `env(safe-area-inset-*)` | DOC-02 | `test_safe_areas` |
| **RNF-02** | Design Tokens nobres oficiais da IBNS | Paleta `#0c4786`, `#037fba`, Glassmorphism | DOC-02 | `test_design_tokens` |
| **RNF-03** | Resiliência offline com fallback em LocalStorage | Client Adapter `StorageAdapter` | DOC-04, DOC-08 | `test_offline_fallback` |

---

## 3. Controle de Versões & Sign-offs
- **v1.0.0 (08/11/2026)**: Sprint 1 de Redesenho UI/UX com alinhamento Claro Design Studio AI e identidade visual IBNS (105 testes).
- **v2.0.0 (08/11/2026)**: Sprint 2 de Templates Litúrgicos Canônicos, Cálculo de Horários e Holyrics Relay (140 testes).
- **v3.0.0 (15/11/2026)**: Sprint 3 de Holyrics Ao Vivo Global, Visão Pública vs Equipe, Admin no Header e Culto de Ação de Graças (167 testes).
- **v3.1.0 (15/11/2026)**: Sprint 3.1 de Envio Universal Holyrics, Permissões Avançadas, Filtros Ano/Mês e UX Calendário (171 testes).
- **v3.2.0 (16/11/2026)**: Sprint 3.2 de Padronização Completa do Repertório no Holyrics (185 músicas ativas, 4.347 slides, max 2 linhas/slide, tags canônicas de cores e 173 testes QA-PASS e SEC-PASS homologados).
- **v4.0.0 (30/12/2026)**: Sprint 4 de Configuração Holyrics Multi-dispositivo na Nuvem (Supabase Orbit RLS + `holyrics-relay` v3 PBKDF2-SHA256 100k, whitelist, `X-IBNS-Admin-Key` mín. 12 chars, `profile_id` ADM-only, cache/rate-limit limitados, máscaras `3+3`, remoção total de segredos do cliente e testes por SHA-256; 199/199 `QA-PASS`, 14/14 smoke-tests, `SEC-PASS` e `9.5/10 APPROVED` Attempt 3/5).
