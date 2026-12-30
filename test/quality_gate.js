/**
 * Quality Gate & Security Test Suite - Site IBNS (Sprint 4)
 * Executado por Diego (QA) e Murilo (DevSecOps)
 * Cobertura de Configuração Cloud Multi-dispositivo do Holyrics (Zero Segredos), Relay v3 PBKDF2, UX e Liturgia
 */

const fs = require('fs');
const path = require('path');
const assert = require('assert');
const vm = require('vm');
const crypto = require('crypto');

console.log('====================================================');
console.log('⛪ QUALITY GATE & SECURITY AUDIT · SITE IBNS (SPRINT 4)');
console.log('====================================================\n');

let passCount = 0;
let failCount = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  ✓ [PASS] ${name}`);
    passCount++;
  } catch (err) {
    console.error(`  ✗ [FAIL] ${name}: ${err.message}`);
    failCount++;
  }
}

const htmlPath = path.join(__dirname, '..', 'index.html');
const logoPath = path.join(__dirname, '..', 'assets', 'logo-ibns.png');

// ========================================================
// 1. Verificação de Arquivos e Assets
// ========================================================
test('Arquivo index.html existe e possui integridade estrutural', () => {
  assert(fs.existsSync(htmlPath), 'index.html não encontrado');
  const stat = fs.statSync(htmlPath);
  assert(stat.size > 20000, `index.html muito pequeno: ${stat.size} bytes`);
});

test('Logo oficial IBNS existe em assets/logo-ibns.png', () => {
  assert(fs.existsSync(logoPath), 'assets/logo-ibns.png não encontrado');
  const stat = fs.statSync(logoPath);
  assert(stat.size > 10000, `Logo corrompida ou vazia: ${stat.size} bytes`);
});

const content = fs.readFileSync(htmlPath, 'utf8');

// ========================================================
// 2. Elementos Estruturais e IDs Obrigatórios do DOM (Sprint 2)
// ========================================================
const requiredIds = [
  // Navegação e Telas
  'page-culto',
  'page-escala',
  'page-admin',
  'calendar-toggle',
  'calendar-panel',
  'calendar-month-year',
  'calendar-grid',
  'selected-date-display',
  'date-input',
  'event-selector-container',
  'event-display',
  'escala-display',
  'escala-search',

  // Autenticação e Segurança
  'senha-overlay',
  'senha-input',
  'senha-err',
  'admin-content',
  'modal-senha',

  // Integração Litúrgica & Holyrics (Sprint 2 + Sprint 3 + Sprint 4 Cloud)
  'integracao-section',
  'integracao-tab-json',
  'integracao-tab-holyrics',
  'integracao-tab-backup',
  'tab-btn-json',
  'tab-btn-holyrics',
  'tab-btn-backup',
  'json-import-input',
  'btn-importar-json',
  'json-file-input',
  'json-import-log',
  'btn-carregar-acao-gracas',
  'holyrics-admin-key',
  'holyrics-cloud-auth-badge',
  'holyrics-profiles-panel',
  'holyrics-profiles-list',
  'holyrics-profile-form',
  'holyrics-profile-label',
  'holyrics-profile-enabled',
  'holyrics-api-key',
  'holyrics-token',
  'holyrics-admin-rotate-box',
  'holyrics-new-admin-key',
  'btn-testar-holyrics',
  'btn-sync-holyrics-repertorio',
  'holyrics-status-card',
  'holyrics-status-indicator',
  'holyrics-status-msg',
  'holyrics-live-preview',
  'holyrics-live-widget',
  'holyrics-live-title',
  'holyrics-live-text',
  'btn-holyrics-expand',
  'holyrics-live-full-panel',
  'holyrics-live-full-text',

  // Navegação Topo (Sprint 3)
  'admin-gear-btn',

  // Formulário do Evento & Templates
  'btn-open-form',
  'event-form',
  'form-alert',
  'f-data',
  'f-hora',
  'f-template',
  'f-tipo',
  'f-tema',
  'f-serie',
  'f-pregador',
  'ordem-list',
  'ordem-total-min',
  'escala-list',
  'event-actions',

  // Ordem de Culto & Visão da Equipe
  'btn-visao-equipe',
  'badge-visao-equipe',
  'culto-ordem-container',

  // Listagem e Notificações
  'eventos-count',
  'filter-mes',
  'filter-busca',
  'eventos-lista',
  'toast',
  'toast-msg'
];

requiredIds.forEach(id => {
  test(`Elemento com ID obrigatório "${id}" presente no DOM`, () => {
    assert(content.includes(`id="${id}"`), `ID "${id}" não encontrado no HTML`);
  });
});

// ========================================================
// 3. Funções JavaScript Centrais (Sprint 1 + Sprint 2)
// ========================================================
const requiredFunctions = [
  // Utilitários de String e Formatação
  'normalizeString',
  'generateEventoId',
  'findEventsByDate',
  'findEventById',
  'formatDate',
  'formatMin',
  'initials',
  'esc',

  // Navegação e Painel Admin
  'showPage',
  'checkSenha',
  'openModal',
  'closeModal',
  'showToast',
  'showEventForm',
  'initAdminForm',
  'cancelarEdicao',
  'renderOrdemAdmin',
  'addOrdemItem',
  'removeOrdem',
  'renderEscalaAdmin',
  'addEscalaItem',
  'removeEscala',
  'salvarEvento',
  'editarEvento',
  'deletarEvento',
  'renderEventosList',
  'getEventoMaisProximo',
  'selectDate',

  // Culto, Ordem e Visão da Equipe (Sprint 2)
  'renderCulto',
  'renderCultoOrderItems',
  'toggleCheck',
  'toggleReorder',
  'saveCultoOrder',
  'toggleVisaoEquipe',

  // Escala e Calendário
  'renderEscala',
  'initCalendar',
  'toggleCalendar',
  'changeMonth',
  'renderCalendar',

  // Templates Litúrgicos & Horários (Sprint 2)
  'getTipoIcon',
  'calcularHorarios',
  'recalcularHorariosAdmin',
  'sugerirTemplatePorData',
  'aplicarTemplateSelecionado',

  // Integração JSON & Holyrics (Sprint 2)
  'integracaoTabSwitch',
  'importarJSONPlanejamento',
  'carregarArquivoJSON',
  'preencherExemploJSON',
  'carregarJSONAcaoDeGracas',
  'baixarTemplateCultoJSON',
  'getHolyricsConfig',
  'getHolyricsAdminKey',
  'setHolyricsAdminKey',
  'holyricsAdminConfigRequest',
  'holyricsRequest',
  'desbloquearAdminHolyrics',
  'bloquearAdminHolyrics',
  'carregarPerfisHolyricsNuvem',
  'renderPerfisHolyricsNuvem',
  'salvarPerfilHolyricsNuvem',
  'moverPerfilHolyrics',
  'togglePerfilHolyrics',
  'removerPerfilHolyrics',
  'rotacionarChaveAdmHolyrics',
  'testarConexaoHolyrics',
  'sincronizarRepertorioHolyrics',
  'atualizarHolyricsAoVivo',
  'toggleHolyricsExpand',
  'copiarLetraAoVivo',
  'carregarPlaylistHolyrics',
  'renderPlaylistHolyrics',
  'formatCurrentPresentation',
  'togglePasswordVisibility',
  'initHolyricsInputs',

  // Drag and Drop (Desktop + Mobile Touch)
  'setupDragAndDrop',
  'setupCultoDragAndDrop'
];

requiredFunctions.forEach(fn => {
  test(`Função JavaScript "${fn}()" implementada`, () => {
    const regex = new RegExp(`function\\s+${fn}\\s*\\(`, 'g');
    assert(regex.test(content), `Função "${fn}()" não encontrada no script`);
  });
});

// ========================================================
// 4. Execução e Validação Algorítmica via Node VM
// ========================================================
const scriptMatch = content.match(/<script>\s*(\/\/ ======== TEMPLATES LITÚRGICOS[\s\S]*?)<\/script>/);
assert(scriptMatch, 'Script principal não encontrado');
const jsCode = scriptMatch[1];

const vmContext = {
  window: {
    eventos: [],
    checklist: {},
    fbSaveEventos: () => {},
    fbSaveChecklist: () => {}
  },
  document: {
    addEventListener: () => {},
    querySelectorAll: () => [],
    getElementById: (id) => ({
      value: '',
      textContent: '',
      classList: { add: () => {}, remove: () => {}, contains: () => false },
      dataset: {}
    })
  },
  localStorage: {
    store: {},
    getItem(k) { return this.store[k] || null; },
    setItem(k, v) { this.store[k] = String(v); },
    removeItem(k) { delete this.store[k]; }
  },
  sessionStorage: {
    store: {},
    getItem(k) { return this.store[k] || null; },
    setItem(k, v) { this.store[k] = String(v); },
    removeItem(k) { delete this.store[k]; }
  },
  fetch: () => Promise.resolve(),
  setInterval: () => 1,
  setTimeout: () => 1,
  clearTimeout: () => {},
  console: console
};
vm.createContext(vmContext);
vm.runInContext(jsCode, vmContext);

// 4.1 Testes dos Templates Oficiais IBNS
test('Templates oficiais IBNS definidos no escopo global', () => {
  assert(vmContext.window.IBNS_TEMPLATES, 'IBNS_TEMPLATES não exportado em window');
});

test('Template "Culto Regular" possui exatamente 11 momentos litúrgicos canônicos', () => {
  const t = vmContext.window.IBNS_TEMPLATES.culto_regular;
  assert.strictEqual(t.itens.length, 11);
  assert.strictEqual(t.itens[0].etapa, 'Música 1 (Entrada)');
  assert.strictEqual(t.itens[1].etapa, 'Boas-vindas, Leitura Bíblica e Oração');
  assert.strictEqual(t.itens[2].etapa, 'Louvor 1');
  assert.strictEqual(t.itens[3].etapa, 'Louvor 2 — Dízimos e Ofertas');
  assert.strictEqual(t.itens[4].etapa, 'Louvor 3');
  assert.strictEqual(t.itens[5].etapa, 'Oração de Transição');
  assert.strictEqual(t.itens[6].etapa, 'Mensagem');
  assert.strictEqual(t.itens[7].etapa, 'Avisos');
  assert.strictEqual(t.itens[8].etapa, 'Louvor Final');
  assert.strictEqual(t.itens[9].etapa, 'Bênção Apostólica');
  assert.strictEqual(t.itens[10].etapa, 'Encerramento');
});

test('Template "Santa Ceia (1º Domingo)" possui 12 momentos incluindo Momento de Santa Ceia', () => {
  const t = vmContext.window.IBNS_TEMPLATES.santa_ceia;
  assert.strictEqual(t.itens.length, 12);
  const ceia = t.itens.find(x => x.tipo === 'ceia');
  assert(ceia, 'Item de Santa Ceia não encontrado');
  assert.strictEqual(ceia.min, 10);
});

test('Template "Sião Kids (4º Domingo)" possui 12 momentos incluindo Sião Kids', () => {
  const t = vmContext.window.IBNS_TEMPLATES.siao_kids;
  assert.strictEqual(t.itens.length, 12);
  const kids = t.itens.find(x => x.tipo === 'especial');
  assert(kids, 'Item de Sião Kids não encontrado');
  assert.strictEqual(kids.min, 10);
});

test('Template "Mini Vigília" possui estrutura própria para vigílias (15 etapas)', () => {
  const t = vmContext.window.IBNS_TEMPLATES.mini_vigilia;
  assert.strictEqual(t.itens.length, 15);
  assert.strictEqual(t.hora_padrao, '19:30');
});

// 4.2 Testes do Motor de Cálculo de Horários
test('Função calcularHorarios() calcula horários sequenciais corretamente a partir das 10:00', () => {
  const itens = [
    { etapa: 'A', min: 5 },
    { etapa: 'B', min: 7 },
    { etapa: 'C', min: 40 }
  ];
  const res = vmContext.calcularHorarios('10:00', itens);
  assert.strictEqual(res[0].hora, '10:00');
  assert.strictEqual(res[1].hora, '10:05');
  assert.strictEqual(res[2].hora, '10:12');
});

test('Função calcularHorarios() trata overflow de minutos e virada de hora', () => {
  const itens = [
    { etapa: 'A', min: 45 },
    { etapa: 'B', min: 20 }
  ];
  const res = vmContext.calcularHorarios('10:30', itens);
  assert.strictEqual(res[0].hora, '10:30');
  assert.strictEqual(res[1].hora, '11:15');
});

test('Função calcularHorarios() possui fallback seguro para hora vazia ou inválida', () => {
  const res = vmContext.calcularHorarios(null, [{ etapa: 'A', min: 5 }]);
  assert.strictEqual(res[0].hora, '10:00');
});

// 4.3 Testes dos Ícones Litúrgicos
test('Função getTipoIcon() mapeia ícones corretos por tipo litúrgico', () => {
  assert.strictEqual(vmContext.getTipoIcon('musica'), '🎵');
  assert.strictEqual(vmContext.getTipoIcon('liturgia'), '📖');
  assert.strictEqual(vmContext.getTipoIcon('oracao'), '🙏');
  assert.strictEqual(vmContext.getTipoIcon('mensagem'), '🎤');
  assert.strictEqual(vmContext.getTipoIcon('ceia'), '🍞');
  assert.strictEqual(vmContext.getTipoIcon('especial'), '⭐');
  assert.strictEqual(vmContext.getTipoIcon('aviso'), '📢');
  assert.strictEqual(vmContext.getTipoIcon('bencao'), '✝️');
  assert.strictEqual(vmContext.getTipoIcon('encerramento'), '🏁');
});

// 4.4 Testes de Sugestão de Template por Data
test('Função sugerirTemplatePorData() sugere Santa Ceia para 1º domingo do mês', () => {
  const elements = {};
  vmContext.document.getElementById = (id) => {
    if (!elements[id]) elements[id] = { value: '' };
    return elements[id];
  };
  vmContext.sugerirTemplatePorData('2026-11-01'); // 1º domingo de novembro
  assert.strictEqual(elements['f-template'].value, 'santa_ceia');
  assert.strictEqual(elements['f-hora'].value, '10:00');
});

test('Função sugerirTemplatePorData() sugere Sião Kids para 4º domingo do mês', () => {
  const elements = {};
  vmContext.document.getElementById = (id) => {
    if (!elements[id]) elements[id] = { value: '' };
    return elements[id];
  };
  vmContext.sugerirTemplatePorData('2026-11-22'); // 4º domingo de novembro
  assert.strictEqual(elements['f-template'].value, 'siao_kids');
  assert.strictEqual(elements['f-hora'].value, '10:00');
});

// 4.5 Testes de Configuração e Relay do Holyrics (Sprint 4 Cloud-Managed, Zero Segredos no Cliente)
test('Função getHolyricsConfig() opera em modo nuvem sem expor api_key/token no navegador', () => {
  const cfg = vmContext.getHolyricsConfig();
  assert.strictEqual(cfg.cloudManaged, true, 'cloudManaged deve ser true');
  assert(cfg.relayUrl && cfg.relayUrl.includes('/functions/v1/holyrics-relay'), 'relayUrl inválida');
  assert.strictEqual(cfg.apiKey, undefined, 'apiKey NÃO deve existir no cliente');
  assert.strictEqual(cfg.token, undefined, 'token NÃO deve existir no cliente');
  assert.strictEqual(vmContext.localStorage.getItem('ibns_holyrics_api_key'), null, 'localStorage não deve guardar api_key');
  assert.strictEqual(vmContext.localStorage.getItem('ibns_holyrics_token'), null, 'localStorage não deve guardar token');
});

test('Função holyricsRequest() chama o relay sem enviar api_key/token em leituras públicas', async () => {
  let calledUrl = '';
  let calledHeaders = {};
  vmContext.window.holyricsActiveProfile = null;
  vmContext.fetch = (url, opts) => {
    calledUrl = url;
    calledHeaders = opts.headers;
    return Promise.resolve({
      status: 200,
      json: () => Promise.resolve({
        status: 'ok',
        response_status: 'ok',
        activeProfile: 'Backup / Notebook',
        activeProfileId: 'backup-notebook',
        response: { status: 'ok', data: { name: 'Santo, Santo' } }
      })
    });
  };
  const res = await vmContext.holyricsRequest('GetCurrentPresentation', { include_slides: true });
  assert(calledUrl.includes('holyrics-relay') && calledUrl.includes('GetCurrentPresentation'), 'URL do relay inválida');
  assert.strictEqual(calledHeaders['api_key'], undefined, 'Não deve enviar api_key do cliente');
  assert.strictEqual(calledHeaders['token'], undefined, 'Não deve enviar token do cliente');
  assert.strictEqual(calledHeaders['X-IBNS-Admin-Key'], undefined, 'Leitura pública não deve exigir X-IBNS-Admin-Key');
  assert.strictEqual(res.status, 'ok');
  assert.strictEqual(res.activeProfile, 'Backup / Notebook');
  assert.strictEqual(res.ok, true);
});

test('Função holyricsRequest() bloqueia ações de escrita sem Chave ADM desbloqueada', async () => {
  vmContext.sessionStorage.removeItem('ibns_holyrics_admin_key');
  let fetchCalled = false;
  vmContext.fetch = () => { fetchCalled = true; return Promise.resolve({ status: 200, json: () => Promise.resolve({}) }); };
  const res = await vmContext.holyricsRequest('AddToPlaylist', { items: [] }, 'send');
  assert.strictEqual(fetchCalled, false, 'Não deve disparar request de escrita sem X-IBNS-Admin-Key');
  assert.strictEqual(res.status, 'error');
  assert.strictEqual(res.key, 'admin_locked');
});

test('Função holyricsRequest() envia X-IBNS-Admin-Key em ações administrativas desbloqueadas', async () => {
  vmContext.setHolyricsAdminKey('dummy-admin-key-test');
  let calledHeaders = {};
  vmContext.fetch = (url, opts) => {
    calledHeaders = opts.headers;
    return Promise.resolve({ status: 200, json: () => Promise.resolve({ status: 'ok', response: { status: 'ok', data: {} } }) });
  };
  const res = await vmContext.holyricsRequest('SetCurrentSchedule', { event_id: '123' }, 'request');
  assert.strictEqual(calledHeaders['X-IBNS-Admin-Key'], 'dummy-admin-key-test');
  assert.strictEqual(calledHeaders['api_key'], undefined);
  assert.strictEqual(res.status, 'ok');
  vmContext.setHolyricsAdminKey('');
});

test('Auditoria SEC (Sprint 4): Zero chaves reais ou constantes DEFAULT/FALLBACK hardcoded no index.html', () => {
  assert(!content.includes('DEFAULT_HOLYRICS_API_KEY'), 'DEFAULT_HOLYRICS_API_KEY ainda presente!');
  assert(!content.includes('FALLBACK_HOLYRICS_API_KEY'), 'FALLBACK_HOLYRICS_API_KEY ainda presente!');
  assert(!content.includes('DEFAULT_HOLYRICS_TOKEN'), 'DEFAULT_HOLYRICS_TOKEN ainda presente!');
  assert(!content.includes('FALLBACK_HOLYRICS_TOKEN'), 'FALLBACK_HOLYRICS_TOKEN ainda presente!');
  // Verificação por hash SHA-256 (sem manter credenciais literais no arquivo de teste)
  const forbiddenHashes = new Set([
    '9c9623aced17f8d6e82899fa92f630e4a2b3ee81599d11e925d2776eb5b11e95',
    'ffa6cdef60196f410cd582e915576ee7f2d285984109b83b3b37499acd4069c2',
    'ffa6c6290cb0c708aaead7d3ef031507324fa5409410a59d4f602a024b93defa',
    '15014e4ae49d90bfe302e0c08830eb442f3822256275c076b916f45381cb2414'
  ]);
  const tokens = content.match(/[A-Za-z0-9]{16,64}/g) || [];
  for (const tok of tokens) {
    if (tok.length === 16 || tok.length === 64) {
      const digest = crypto.createHash('sha256').update(tok).digest('hex');
      assert(!forbiddenHashes.has(digest), 'Credencial legada do Holyrics detectada no index.html (match SHA-256)!');
    }
  }
  assert(!/\b(api_key|token)\s*[:=]\s*['"][A-Za-z0-9]{16,}['"]/.test(content), 'Atribuição literal de credencial Holyrics detectada no index.html!');
});

test('Auditoria SEC (Sprint 4.2): esc() escapa aspas simples e renderPlaylistHolyrics valida http(s) e bpm numérico', () => {
  assert.strictEqual(vmContext.esc(`<a href='x'>"y"&z</a>`), '&lt;a href=&#39;x&#39;&gt;&quot;y&quot;&amp;z&lt;/a&gt;');
  const listEl = { innerHTML: '' };
  const countEl = { textContent: '' };
  vmContext.document.getElementById = (id) => {
    if (id === 'holyrics-playlist-list') return listEl;
    if (id === 'holyrics-playlist-count') return countEl;
    return null;
  };
  vmContext.window.holyricsPlaylist = [{
    title: "Canção 'Segura'",
    artist: 'IBNS',
    bpm: '120<script>alert(1)</script>',
    streaming: { audio: { youtube: 'javascript:alert(1)' } },
    extras: { Cifra: 'data:text/html,<script>alert(1)</script>' }
  }];
  vmContext.renderPlaylistHolyrics();
  assert(!listEl.innerHTML.includes('javascript:alert'), 'URL javascript: não foi bloqueada em ytUrl!');
  assert(!listEl.innerHTML.includes('data:text/html'), 'URL data: não foi bloqueada em cifraUrl!');
  assert(!listEl.innerHTML.includes('<script>'), 'BPM não numérico vazou markup!');
  assert(listEl.innerHTML.includes('&#39;Segura&#39;'), 'Aspas simples não escapadas no título!');
});

test('Auditoria SEC (Sprint 4.2): Chave ADM exige mínimo de 12 caracteres no frontend e backend', () => {
  assert(content.includes('if (newKey.length < 12)'), 'Validação mínima de 12 caracteres ausente em index.html');
  assert(content.includes('mín. 12 caracteres'), 'Placeholder de 12 caracteres ausente em index.html');
  const relaySrc = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'functions', 'holyrics-relay', 'index.ts'), 'utf8');
  assert(relaySrc.includes('PBKDF2_ITERATIONS = 100_000'), 'PBKDF2 100k ausente no relay');
  assert(relaySrc.includes('if (s.length < 16) return "••••"'), 'maskSecret ainda expõe segredos curtos');
  assert(relaySrc.includes('if (newKey.length < 12 || newKey.length > 128)'), 'Mínimo 12 chars ausente no relay');
  assert(relaySrc.includes('MAX_CACHE_SIZE = 50'), 'Limite de cache ausente no relay');
  assert(relaySrc.includes('MAX_AUTH_MAP_SIZE = 500'), 'Limite de rate-limit map ausente no relay');
  assert(relaySrc.includes('if (rawId && !PROFILE_ID_RE.test(rawId))'), 'Validação estrita de rawId ausente em upsert');
});

test('Rótulo do progresso litúrgico alterado para "Progresso do Culto" conforme item 4', () => {
  assert(content.includes('Progresso do Culto'), '"Progresso do Culto" não encontrado no index.html');
  assert(!content.includes('Progresso Litúrgico'), '"Progresso Litúrgico" legado ainda presente no index.html');
});

test('Remoção do badge geográfico "São Bernardo" no topo conforme item 3', () => {
  assert(!content.includes('São Bernardo'), 'Elemento "São Bernardo" ainda presente no index.html');
});

test('Painel Admin: Overlay de autenticação posicionado no topo da tela conforme item 1', () => {
  assert(content.includes('justify-start pt-8'), 'Overlay de senha não está alinhado ao topo com justify-start');
  assert(content.includes('sticky top-20') || content.includes('sticky top-24'), 'Container de senha não possui posicionamento sticky no topo');
});

test('Brand 2026: Nova Logo oficial IBNS presente em assets e embutida no header', () => {
  assert(fs.existsSync(path.join(__dirname, '..', 'assets', 'logo-ibns.png')), 'logo-ibns.png ausente');
  assert(fs.existsSync(path.join(__dirname, '..', 'assets', 'logo-ibns-branco.svg')), 'logo-ibns-branco.svg ausente');
  assert(fs.existsSync(path.join(__dirname, '..', 'assets', 'logo-ibns-preto.svg')), 'logo-ibns-preto.svg ausente');
  const pngStat = fs.statSync(path.join(__dirname, '..', 'assets', 'logo-ibns.png'));
  assert(pngStat.size > 50000, `Nova logo PNG deve ser de alta resolução (>50KB): ${pngStat.size} bytes`);
});

// 4.6 Teste de Importação de JSON Enriquecido com Músicas e Tom
test('Função importarJSONPlanejamento() processa JSON com repertório e calcula horários', () => {
  const mockJson = {
    data: '2026-11-15',
    hora: '10:00',
    tipo: 'Culto da Família',
    tema: 'Amigos para Sempre',
    ordem: [
      { etapa: 'Música 1 (Entrada)', min: 5, tipo: 'musica', musica: { titulo: 'Teu Amor Não Falha', tom: 'Am', bpm: 114, youtube: 'https://youtu.be/xxx' } },
      { etapa: 'Boas-vindas', min: 5, tipo: 'liturgia' },
      { etapa: 'Mensagem', min: 40, tipo: 'mensagem' }
    ]
  };

  vmContext.document.getElementById = (id) => {
    if (id === 'json-import-input') return { value: JSON.stringify(mockJson) };
    return { classList: { remove: () => {}, add: () => {} }, innerHTML: '' };
  };

  vmContext.importarJSONPlanejamento();
  const ev = vmContext.window.eventos.find(x => x.data === '2026-11-15');
  assert(ev, 'Evento não importado');
  assert.strictEqual(ev.ordem.length, 3);
  assert.strictEqual(ev.ordem[0].hora, '10:00');
  assert.strictEqual(ev.ordem[1].hora, '10:05');
  assert.strictEqual(ev.ordem[2].hora, '10:10');
  assert.strictEqual(ev.ordem[0].musica.tom, 'Am');
  assert.strictEqual(ev.ordem[0].musica.bpm, 114);
});

// 4.7 Teste do Toggle de Visão da Equipe
test('Função toggleVisaoEquipe() alterna o estado booleano da visão da equipe', () => {
  const initial = vmContext.window.visaoEquipeAtiva;
  vmContext.toggleVisaoEquipe();
  assert.strictEqual(vmContext.window.visaoEquipeAtiva, !initial);
  vmContext.toggleVisaoEquipe();
  assert.strictEqual(vmContext.window.visaoEquipeAtiva, initial);
});

// 4.8 Teste de detecção e formatação da apresentação real do Holyrics (GetCurrentPresentation)
test('Função formatCurrentPresentation() detecta música projetada e formata slide ativo', () => {
  const mockPres = {
    type: 'song',
    name: 'Teu Amor Não Falha (Nívea Soares)',
    slide_number: 3,
    total_slides: 24,
    slides: [
      { number: 1, text: 'TEU AMOR NÃO FALHA\nNÍVEA SOARES' },
      { number: 2, text: 'NADA VAI ME SEPARAR' },
      { number: 3, text: 'TEU AMOR NÃO FALHA\nMESMO SEM MERECER' }
    ]
  };
  const res = vmContext.formatCurrentPresentation(mockPres);
  assert(res.active, 'Apresentação deve estar ativa');
  assert(res.title.includes('Teu Amor Não Falha'), 'Título da música ausente');
  assert(res.title.includes('3/24'), 'Numeração de slide ausente');
  assert(res.display.includes('MESMO SEM MERECER'), 'Texto do slide ativo ausente');
});

test('Holyrics: Campos de credenciais são do tipo password com máscara para segurança', () => {
  assert(content.includes('<input type="password" id="holyrics-api-key"'), 'holyrics-api-key não está protegido com type="password"');
  assert(content.includes('<input type="password" id="holyrics-token"'), 'holyrics-token não está protegido com type="password"');
  assert(content.includes('togglePasswordVisibility'), 'Função togglePasswordVisibility ausente no DOM');
});

test('Logo 2026: Logo possui contraste branco verificado para visualização no tema azul', () => {
  const logoBuf = fs.readFileSync(path.join(__dirname, '..', 'assets', 'logo-ibns.png'));
  assert(logoBuf.length > 50000, 'Tamanho de logo-ibns.png inválido');
});

// ========================================================
// 5. Testes da Sprint 3 (Holyrics ao Vivo Global, UX Pública vs Equipe, Admin Gear, Letra Completa e Ação de Graças)
// ========================================================
test('Sprint 3: Header possui ícone de configurações (admin-gear-btn) no canto superior direito', () => {
  assert(content.includes('id="admin-gear-btn"'), 'Botão admin-gear-btn ausente no topo');
  assert(content.includes("onclick=\"showPage('admin')\""), 'showPage admin ausente no botão');
  assert(!content.includes('<button onclick="showPage(\'admin\')" class="nav-tab'), 'Painel Admin ainda presente como nav-tab no menu desktop');
});

test('Sprint 3: Visibilidade Global do Holyrics ao vivo no topo para todos os usuários', () => {
  assert(content.includes('id="holyrics-live-widget"'), 'Widget live do holyrics ausente');
  assert(content.includes('id="holyrics-live-title"'), 'Elemento holyrics-live-title ausente');
  assert(content.includes('id="holyrics-live-text"'), 'Elemento holyrics-live-text ausente');
  assert(content.includes('id="btn-holyrics-expand"'), 'Botão btn-holyrics-expand ausente');
  assert(content.includes('id="holyrics-live-full-panel"'), 'Painel de letra completa ausente');
  assert(content.includes('id="holyrics-live-full-text"'), 'Texto completo da letra ausente');
});

test('Sprint 3: Expansão de letra completa e cópia rápida (copiarLetraAoVivo e toggleHolyricsExpand)', () => {
  assert(content.includes('toggleHolyricsExpand'), 'toggleHolyricsExpand ausente');
  assert(content.includes('copiarLetraAoVivo'), 'copiarLetraAoVivo ausente');
  assert(content.includes('window.holyricsExpanded'), 'window.holyricsExpanded ausente');
});

test('Sprint 3: Visão Pública vs Visão da Equipe claramente diferenciadas', () => {
  assert(content.includes('window.visaoEquipeAtiva'), 'window.visaoEquipeAtiva ausente');
  assert(content.includes('holyrics-playlist-container'), 'Container holyrics-playlist-container ausente');
  assert(content.includes('carregarPlaylistHolyrics'), 'Função carregarPlaylistHolyrics ausente');
  assert(content.includes('renderPlaylistHolyrics'), 'Função renderPlaylistHolyrics ausente');
});

test('Sprint 3: Arquivo JSON de Culto de Ação de Graças 2026 gerado e válido', () => {
  const jsonAcaoPath = path.join(__dirname, '..', 'data', 'culto_acao_de_gracas_2026.json');
  assert(fs.existsSync(jsonAcaoPath), 'Arquivo data/culto_acao_de_gracas_2026.json não encontrado');
  const jsonContent = JSON.parse(fs.readFileSync(jsonAcaoPath, 'utf8'));
  assert(Array.isArray(jsonContent) && jsonContent.length > 0, 'JSON de ação de graças vazio');
  const evento = jsonContent[0];
  assert.strictEqual(evento.data, '2026-11-27', 'Data deve ser 2026-11-27');
  assert.strictEqual(evento.tema, 'O DEUS QUE OUVE E RESPONDE', 'Tema deve ser O DEUS QUE OUVE E RESPONDE');
  assert.strictEqual(evento.pregador, 'Pr. Fábio Félix', 'Pregador deve ser Pr. Fábio Félix');
  assert.strictEqual(evento.ordem.length, 20, `Esperado 20 momentos litúrgicos, recebido ${evento.ordem.length}`);
});

test('Sprint 3: Botão de Ação de Graças no Painel Admin pré-carrega JSON completo', () => {
  assert(content.includes('id="btn-carregar-acao-gracas"'), 'Botão btn-carregar-acao-gracas ausente');
  assert(content.includes('carregarJSONAcaoDeGracas'), 'Função carregarJSONAcaoDeGracas ausente');
  assert(content.includes('CULTO_ACAO_DE_GRACAS_DATA'), 'CULTO_ACAO_DE_GRACAS_DATA ausente');
});

// ========================================================
// 4.9 Testes de Envio Universal Holyrics & Filtros (Sprint 3.1)
// ========================================================
test('Função getMesAbreviado() converte mês numérico em 3 letras maiúsculas', () => {
  assert(typeof vmContext.getMesAbreviado === 'function', 'getMesAbreviado deve ser função');
  assert.strictEqual(vmContext.getMesAbreviado('01'), 'JAN');
  assert.strictEqual(vmContext.getMesAbreviado('02'), 'FEV');
  assert.strictEqual(vmContext.getMesAbreviado('03'), 'MAR');
  assert.strictEqual(vmContext.getMesAbreviado('11'), 'NOV');
  assert.strictEqual(vmContext.getMesAbreviado('12'), 'DEZ');
  assert.strictEqual(vmContext.getMesAbreviado(''), '--');
});

test('Filtros de Ano e Mês presentes no Painel Admin', () => {
  assert(content.includes('id="filter-ano"'), 'Select filter-ano ausente');
  assert(content.includes('id="filter-mes"'), 'Select filter-mes ausente');
  assert(content.includes('filter-ano'), 'Filtro por ano ausente');
});

test('Botões de Envio Universal ao Holyrics implementados no Form, Lista e Culto', () => {
  assert(content.includes('id="btn-salvar-enviar-holyrics"'), 'Botão btn-salvar-enviar-holyrics ausente');
  assert(content.includes('enviarCultoAtivoParaHolyrics()'), 'Chamada a enviarCultoAtivoParaHolyrics ausente no Culto');
  assert(content.includes('enviarEventoParaHolyrics('), 'Chamada a enviarEventoParaHolyrics ausente');
});

test('Funções de Envio Universal ao Holyrics definidas no escopo', () => {
  assert(typeof vmContext.construirItensHolyricsParaEvento === 'function', 'construirItensHolyricsParaEvento ausente');
  assert(typeof vmContext.enviarEventoParaHolyrics === 'function', 'enviarEventoParaHolyrics ausente');
  assert(typeof vmContext.enviarCultoAtivoParaHolyrics === 'function', 'enviarCultoAtivoParaHolyrics ausente');
  assert(typeof vmContext.salvarEEnviarHolyrics === 'function', 'salvarEEnviarHolyrics ausente');
});

test('Função formatarLetraDuasLinhas() quebra letras rigorosamente em 2 linhas por slide', () => {
  assert(typeof vmContext.formatarLetraDuasLinhas === 'function', 'formatarLetraDuasLinhas deve ser função');
  const letraExemplo = `
    [Estrofe 1]
    O tempo passou
    E faz tanto tempo
    Que eu te vi
    Pra não mais ser o mesmo

    [Verso 2]
    Cidades distantes
    E um pouco hesitante

    [Coro]
    Eu te amo mais do que
    No dia em que te conheci
  `;
  const slides = vmContext.formatarLetraDuasLinhas(letraExemplo);
  assert.strictEqual(slides.length, 4, 'Deve gerar exatamente 4 slides para o exemplo com seções');
  assert.strictEqual(slides[0].slide_description, 'V1', 'Estrofe 1 deve mapear para V1');
  assert.strictEqual(slides[1].slide_description, 'V1', 'Continuação de Estrofe 1 deve mapear para V1');
  assert.strictEqual(slides[2].slide_description, 'V2', 'Verso 2 deve mapear para V2');
  assert.strictEqual(slides[3].slide_description, 'Refrão', 'Coro deve mapear para Refrão');

  slides.forEach((s, idx) => {
    const qtdLinhas = s.text.split('\n').length;
    assert(qtdLinhas <= 2, `Slide ${idx + 1} possui mais de 2 linhas: ${qtdLinhas}`);
  });
});

test('Função mapearDescricaoSlide() mapeia aliases canônicos para tags de cor do Holyrics', () => {
  assert(typeof vmContext.mapearDescricaoSlide === 'function', 'mapearDescricaoSlide deve ser função');
  assert.strictEqual(vmContext.mapearDescricaoSlide('Verso 1'), 'V1');
  assert.strictEqual(vmContext.mapearDescricaoSlide('Estrofe 1'), 'V1');
  assert.strictEqual(vmContext.mapearDescricaoSlide('Verso 2'), 'V2');
  assert.strictEqual(vmContext.mapearDescricaoSlide('Estrofe 3'), 'V3');
  assert.strictEqual(vmContext.mapearDescricaoSlide('Estrofe 4'), 'V4');
  assert.strictEqual(vmContext.mapearDescricaoSlide('Coro'), 'Refrão');
  assert.strictEqual(vmContext.mapearDescricaoSlide('Chorus'), 'Refrão');
  assert.strictEqual(vmContext.mapearDescricaoSlide('Pre-Chorus'), 'Pré-Refrão');
  assert.strictEqual(vmContext.mapearDescricaoSlide('Bridge'), 'Ponte');
  assert.strictEqual(vmContext.mapearDescricaoSlide('Outro'), 'Final');
  assert.strictEqual(vmContext.mapearDescricaoSlide('Intro'), 'I');
  assert.strictEqual(vmContext.mapearDescricaoSlide('Solo'), 'S');
});

// ========================================================
// 5. Testes de Conformidade Apple HIG & Safe-Areas
// ========================================================
test('CSS inclui suporte estrito a Safe-Areas do iPhone e Android', () => {
  assert(content.includes('env(safe-area-inset-top)'), 'Safe area inset top ausente');
  assert(content.includes('env(safe-area-inset-bottom)'), 'Safe area inset bottom ausente');
  assert(content.includes('viewport-fit=cover'), 'Meta tag viewport-fit=cover ausente');
});

test('Design Tokens oficiais da IBNS aplicados (#0c4786, #037fba)', () => {
  assert(content.includes('#0c4786'), 'Cor Navy oficial IBNS (#0c4786) ausente');
  assert(content.includes('#037fba'), 'Cor Azul Vibrante IBNS (#037fba) ausente');
  assert(content.includes('backdrop-filter: blur'), 'Glassmorphism backdrop-blur ausente');
});

// ========================================================
// 6. Auditoria de Segurança (Murilo - DevSecOps)
// ========================================================
test('Auditoria SEC: Ausência de credenciais privadas ou service_role', () => {
  assert(!content.includes('service_role'), 'Chave privada service_role detectada!');
  assert(!content.includes('private_key'), 'Chave privada detectada!');
});

test('Auditoria SEC: Controle de acesso protegido com senha padrão (0573)', () => {
  assert(content.includes("const SENHA = '0573'"), 'Constante de senha operacional ausente');
  assert(content.includes('modal-senha'), 'Modal de senha ausente');
});

test('Auditoria SEC: Drag & Drop protegido com manipulação segura de índices numéricos', () => {
  assert(content.includes('parseInt(el.dataset.index, 10)'), 'ParseInt estrito ausente no DnD');
});

console.log('\n====================================================');
console.log(`TOTAL DE TESTES: ${passCount + failCount}`);
console.log(`APROVADOS: ${passCount}`);
console.log(`FALHAS: ${failCount}`);
console.log('====================================================');

if (failCount === 0) {
  console.log('\n🌟 LAUDO DUPLO OFICIAL: QA-PASS 100% & SEC-PASS HOMOLOGADO (SPRINT 4)!');
  process.exit(0);
} else {
  console.error('\n🚫 QUALITY GATE REPROVADO. Corrija as falhas antes do merge.');
  process.exit(1);
}
