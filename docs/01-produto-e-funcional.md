# DOC-01 · Especificação de Produto & Negócio

| Metadado | Detalhe |
| :--- | :--- |
| **Código** | DOC-01-PRODUTO |
| **Projeto** | Site IBNS (Liturgia, Escalas e Painel Operacional) |
| **Responsável** | Camila (Product & UX/UI Designer) & Rodrigo (Tech Lead) |
| **Data** | 16/11/2026 |
| **Status** | Homologado · Sprint 3.2 |

---

## 1. Visão do Produto & Personas

### 1.1. Visão Geral
O Site IBNS é o sistema operacional de apoio ao púlpito, equipes ministeriais e voluntários da Igreja Batista Nova Sião em São Bernardo do Campo. Ele centraliza a liturgia em tempo real (Run Sheet), as escalas de voluntários, o monitoramento do telão (Holyrics) e a administração de eventos litúrgicos com sincronização imediata em múltiplos dispositivos.

### 1.2. Personas Atendidas
1. **Dirigente do Culto / Pastor**: No altar com tablet ou celular, acompanha a ordem de culto, tempos estimados por etapa, transições de momento e checklist de execução.
2. **Voluntário Escalado (Louvor, Som, Transmissão, Recepção, Sião Kids)**: Consulta a data e escala semanal, visualizando sua equipe e função.
3. **Equipe de Mídia & Projeção**: Monitora o telão em tempo real e dispara a liturgia completa para o Holyrics com um clique.
4. **Secretaria / Gestor Litúrgico (Admin)**: Alimenta o sistema via formulário intuitivo, JSON estruturado ou planilha oficial do Google Sheets (CSV).

---

## 2. Matriz de Requisitos Funcionais (RF) e Não-Funcionais (RNF)

### Requisitos Funcionais
- **RF-001 (Run Sheet Litúrgico)**: Exibir momento litúrgico, responsável e duração estimada.
- **RF-002 (Checklist em Tempo Real)**: Permitir marcar momentos concluídos com sincronização instantânea via Firebase para todos os dispositivos conectados.
- **RF-003 (Reordenação Dinâmica)**: Permitir reordenar as etapas no meio do culto com drag-and-drop desktop e mobile touch.
- **RF-004 (Visualização de Escalas)**: Listar voluntários agrupados por ministério com busca rápida.
- **RF-005 (Painel Administrativo com Proteção)**: Bloqueio por senha (`0573`) com interface inspirada no padrão Apple, posicionado no topo via ícone de engrenagem ⚙️.
- **RF-006 (Integração Google Sheets)**: Importar eventos, ordens e escalas a partir de URLs CSV públicas.
- **RF-007 (Backup JSON)**: Exportar e importar backup completo offline.
- **RF-008 (Holyrics Ao Vivo & Expansão de Letra)**: Widget global no topo exibindo a música e slide projetados em tempo real com botão de expansão de letra completa e cópia rápida.
- **RF-009 (Diferenciação de Visão Pública vs Equipe)**: Visão congregação limpa com botão "Ouvir" vs visão técnica detalhada com checklist, dados musicais e playlist de mídia do Holyrics.
- **RF-010 (Envio Universal ao Telão do Holyrics)**: Disparo da ordem completa de qualquer culto (novo ou existente) diretamente para o software de projeção da igreja via celular ou desktop.
- **RF-011 (Filtros de Ano e Mês & UX de Calendário)**: Filtros rápidos no Painel Admin e cartões de evento exibindo o mês abreviado em 3 dígitos (ex: `NOV`, `JAN`, `FEV`) com o dia em destaque numérico.
- **RF-012 (Padronização Canônica de Repertório)**: Quebra automática de letras no padrão estrito de 2 linhas por slide e atribuição das 10 tags canônicas de cores unificadas (`V1`, `V2`, `V3`, `V4`, `Refrão`, `Pré-Refrão`, `Ponte`, `Final`, `I`, `S`).

### Requisitos Não-Funcionais
- **RNF-001 (Apple HIG & Design Tokens IBNS)**: Cores `#0c4786` e `#037fba`, Glassmorphism e Segmented Controls.
- **RNF-002 (Compatibilidade Zero-Cost)**: Execução 100% estática compatível com GitHub Pages e Vercel sem necessidade de servidor Node.js.
- **RNF-003 (Safe-Areas & Mobile First)**: Suporte obrigatório a entalhes (notches) e barras home de iPhones e Androids.
- **RNF-004 (Resiliência Offline)**: Fallback transparente para LocalStorage em caso de instabilidade de rede.
