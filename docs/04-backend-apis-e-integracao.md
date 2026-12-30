# DOC-04 · Integrações em Tempo Real (Firebase, Google Sheets & Holyrics)

| Metadado | Detalhe |
| :--- | :--- |
| **Código** | DOC-04-INTEGRACOES |
| **Projeto** | Site IBNS (Liturgia, Escalas e Painel Operacional) |
| **Responsável** | Rafael (Backend Engineer) & Otávio (DBA) |
| **Data** | 30/12/2026 |
| **Status** | Homologado · Sprint 4 (Cloud Config & Zero Secrets) |

---

## 1. Firebase Realtime Database
- **Instância**: `https://siteibns-default-rtdb.firebaseio.com`
- **Nós de Dados**:
  - `ibns/eventos`: Array de eventos litúrgicos com ordens e escalas.
  - `ibns/checklist`: Objeto indexado por chave do evento (`YYYY-MM-DD_tipo`) com booleans de cada etapa.
  - `ibns/sheets_config`: URLs de configuração pública das planilhas em CSV.
- **Protocolo de Escuta**: Módulo ES oficial (`@firebase/database`) com `onValue()` garantindo atualização reativa em menos de 100ms.

---

## 2. Google Sheets CSV Pipeline
- Suporte a exportação nativa do Google Drive (`/export?format=csv&gid=...`).
- O parser `parseCSV()` suporta múltiplos delimitadores (vírgula `,`, ponto-e-vírgula `;` e tabulação `\t`), com descarte automático de aspas delimitadoras e normalização de strings.
- Log de importação retrátil com auditoria linha a linha.

---

## 3. Integração com Holyrics API Server & Relay v2 (Multi-dispositivo)
- **Arquitetura de Conexão (Sprint 4):**
  - **Zero chaves no navegador:** `index.html` não armazena nem envia `api_key` ou `token` (nem em código-fonte nem em `localStorage`). Todas as chamadas passam pela Edge Function **`holyrics-relay` v2** hospedada no Supabase `Orbit` (`ubfpofubcgzdotbyzjaz`, `sa-east-1`).
  - **Perfis na nuvem:** `public.ibns_holyrics_profiles` (RLS fechado para `anon`/`authenticated`, acesso exclusivo `service_role`) mantém todos os PCs configurados (`Oficial Igreja`, `Backup / Notebook` e novos perfis criados pelo ADM), com `priority`, `enabled`, `last_status`, `last_version` e `last_checked_at`.
  - **Leitura pública segura (whitelist read-only):** `GetCurrentPresentation`, `GetLyricsPlaylist`, `GetMediaPlaylist`, `GetSlideDescriptions`, `GetCurrentSchedule` e `GetSchedules` funcionam em qualquer celular/PC sem chave, com **failover automático**, cache de memória (`4s`) e timeout (`8s`).
  - **Ações administrativas e escrita protegidas:** `?mode=admin-config` (`GET`, `upsert`, `test_all`, `reorder`, `delete`, `rotate_admin_key`) e ações de mutação no Holyrics (`CreateSong`, `EditSong`, `AddToPlaylist`, `SetCurrentSchedule`, etc.) exigem o header `X-IBNS-Admin-Key`, validado via hash SHA-256 com salt aleatório em `public.ibns_holyrics_admin`, comparação em tempo constante e rate-limit (`10 falhas / 5 min` por IP).
  - **Mascaramento:** respostas do backend nunca retornam `api_key` nem `token` em texto puro (apenas `QxEaQa••••SLX9`).
  - **Cofre operacional de referência:** credenciais completas dos PCs permanecem fora do repositório, em `Holyrics.txt` no Google Drive oficial da IBNS.
- **Endpoints Chave Homologados**:
  - `GetCurrentPresentation`: Monitora o slide e cântico atualmente projetados no telão com atualização ao vivo.
  - `GetLyricsPlaylist`: Recupera a lista ordenada de músicas e mídias da playlist litúrgica.
  - `GetSongs` / `GetSong`: Consulta metadados e slides do acervo de músicas.
  - `CreateSong` / `EditSong`: Criação e atualização de letras e slides diretamente via sistema web.
  - `GetSlideDescriptions`: Leitura das configurações e agrupamento visual de tags de cores.
- **Permissões Avançadas de Sistema (Holyrics Desktop)**:
  - Homologadas em: *Arquivo > Configurações > Avançado > JavaScript > Configurações > Permissões Avançadas*.
  - Acesso liberado para operações remotas de edição de repertório e controle de playlist.

---

## 4. Padronização de Repertório & Quebras de Linha
- **Regra dos 2 Versos:** Função `formatarLetraDuasLinhas()` processa qualquer texto garantindo no máximo 2 linhas por slide (`\n`).
- **Mapeamento de Cores:** Função `mapearDescricaoSlide()` associa os nomes de seções litúrgicas às 10 tags canônicas unificadas (`V1`, `V2`, `V3`, `V4`, `Refrão`, `Pré-Refrão`, `Ponte`, `Final`, `I`, `S`).
- **Limite de Payload:** Sanitização defensiva mantendo requisições abaixo de 20 KB (`max: 20kb`), garantindo suporte seguro a medleys extensos (100+ slides).
