/**
 * 【職責】SpringBootDemo 操作手冊劇本（EOS 機制 5，自動截圖＋紅框標註）：Vue 3 ESM 訂單管理頁 → 新增訂單 → 名詞小辭典。
 * 【技巧】前台是 `frontend/` 純靜態檔（Vue／axios／Tailwind 皆走 CDN，截圖機器需能上網）；
 *        Spring Boot（:8080）不服務它，所以 run-manual.ps1 會用 serve-frontend.mjs 在 :5500 臨時伺服，
 *        axios 直打 `http://localhost:8080/api/orders`（後端 WebConfig 已允許 CORS）。
 *        頁面用 alert／confirm，劇本先註冊 dialog 自動接受，避免卡住。
 * 【概念】真開埠 ≠ check；後端沒起來時 run-manual.ps1 直接停下並提示，不產半套手冊。
 */

export const config = {
  baseUrl: 'http://localhost:5500',
  readySelector: '[data-testid="nav-glossary"]'
};

export const meta = {
  title: 'SpringBootDemo 操作手冊',
  subtitle: 'Vue 3 ESM 訂單管理：新增訂單、訂單清單、名詞小辭典（自動截圖產生）',
  home: '/',
  prereq: [
    { item: '後端', value: 'http://localhost:8080/api/orders', note: 'Gradle `bootRun`（勿對 *Application 綠箭頭）；H2 in-memory' },
    { item: '前台', value: 'http://localhost:5500/', note: '`run-manual.ps1` 自動以 `docs/manual/serve-frontend.mjs` 臨時伺服 `frontend/`；平常可直接開 `frontend/index.html`' },
    { item: '網路', value: 'CDN', note: 'Tailwind／Vue／axios 走 CDN，需連網' },
    { item: '驗證', value: 'check.ps1', note: '單元＋整合不進本手冊' }
  ]
};

export const chapters = [
  { id: 'start', title: '開始：首頁與教學入口' },
  { id: 'orders', title: '訂單：新增與清單' },
  { id: 'learn', title: '學習：名詞小辭典' }
];

export const outcomes = [];

export const steps = [
  {
    id: 'overview',
    chapter: 'start',
    title: '首頁全貌',
    shot: 'full',
    async run({ ui, state }) {
      if (!state.dialogHooked) {
        ui.page.on('dialog', (d) => { d.accept().catch(() => {}); });
        state.dialogHooked = true;
      }
      await ui.open('/');
    },
    callouts: [
      { sel: '[data-testid="nav-glossary"]', text: '名詞小辭典：專有名詞白話表（連結列最前）' },
      { sel: '[data-testid="nav-manual"]', text: '操作手冊：新分頁開啟本手冊（名詞小辭典之後）' },
      { sel: '#customer-name', text: '新增表單：客戶名稱' },
      { sel: '[data-testid="btn-create"]', text: '確認新增訂單：POST /api/orders' },
      { sel: '[data-testid="btn-refresh"]', text: '重新整理：GET /api/orders' }
    ],
    purpose: '一頁看懂：上方教學入口、中間新增表單、下方訂單清單。',
    ops: ['開啟 http://localhost:5500/（或直接開 frontend/index.html）', '確認教學入口與表單可見'],
    expect: '首頁載入；新增表單與訂單清單區塊可見。',
    cases: [],
    api: 'GET /api/orders',
    traceKey: null
  },
  {
    id: 'create-order',
    chapter: 'orders',
    title: '新增一筆訂單',
    shot: 'full',
    async run({ ui, state }) {
      state.product = `手冊示範商品-${Date.now() % 10000}`;
      await ui.fill('#customer-name', '手冊測試客戶');
      await ui.fill('#product-name', state.product);
      await ui.fill('#quantity', '3');
      await ui.fill('#price', '120');
      const r = await ui.clickAndWait('[data-testid="btn-create"]', (u, m) => m === 'POST' && /\/api\/orders\/?$/.test(u));
      state.createStatus = r.status;
      await ui.page.waitForFunction(
        (name) => [...document.querySelectorAll('[data-testid="order-row"]')].some((e) => e.textContent.includes(name)),
        { timeout: 15000 }, state.product
      );
    },
    callouts: [
      { sel: '#customer-name', text: '客戶名稱：手冊測試客戶' },
      { sel: '#product-name', text: (s) => `商品名稱：${s.product ?? ''}` },
      { sel: '#quantity', text: '數量 3' },
      { sel: '#price', text: '單價 120' },
      { sel: '[data-testid="order-row"]', text: '訂單清單：新訂單出現在列表（狀態徽章由後端回傳）' }
    ],
    purpose: '前端用 axios 直打後端 REST；成功後會 alert 並重新載入清單。',
    ops: ['填客戶、商品、數量、單價', '按「確認新增訂單」', '在「訂單清單」找到新列'],
    expect: (s) => `POST /api/orders HTTP ${s.createStatus ?? '?'}；清單多一筆「${s.product ?? ''}」。`,
    cases: [],
    api: 'POST /api/orders',
    traceKey: null
  },
  {
    id: 'glossary',
    chapter: 'learn',
    title: '名詞小辭典',
    shot: 'full',
    async run({ ui }) {
      await ui.openGlossary();
    },
    callouts: [
      { sel: 'h1', text: '名詞小辭典標題' },
      { sel: 'table', text: '名詞白話表', optional: true }
    ],
    purpose: '遇到不熟的專有名詞（JPA、Kafka、TCC…）先查這頁。',
    ops: ['首頁點「名詞小辭典」或開 /docs/glossary.html', '掃過表格'],
    expect: '頁面有標題與名詞列。',
    cases: [],
    api: 'GET /docs/glossary.html（靜態）',
    traceKey: null
  }
];
