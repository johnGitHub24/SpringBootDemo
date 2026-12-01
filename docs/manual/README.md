# SpringBootDemo 操作手冊（自動截圖 · EOS 機制 5）

真開埠後由 Puppeteer 依劇本操作畫面、紅框標註並產出 HTML／Markdown。**不進** `scripts/check.ps1`。

## 產生

```powershell
.\gradlew.bat bootRun                 # 後端 :8080（前台 frontend/ 不由 Spring 服務）
.\docs\run-manual.ps1          # 或 -Headed／-Open／-InstallDeps
.\gradlew.bat bootRun                 # 重啟，processResources 把手冊複製到 static/manual（http://localhost:8080/manual/）
```

## 檔案

| 路徑 | 說明 |
|------|------|
| `flows.mjs` | 劇本（唯一真相；`config.baseUrl` 決定截圖網址） |
| `build-manual.mjs` | 通用執行器＋渲染（callout 可設 `optional: true`；`traceKey` 目前不使用） |
| `serve-frontend.mjs` | 臨時靜態伺服器：`frontend/`＋`frontend/public/`＋`/manual/` → :5500（run-manual.ps1 自動啟停） |
| `操作手冊.html`／`.md` | 產物（尚未產生時為佔位頁；可提交） |
| `shots/*.png` | 步驟截圖；`00-overview.png`＝導覽圖；`_fail-*.png` 為失敗除錯圖（已 gitignore） |

ESM 前台走 CDN（Tailwind／Vue／axios），需連網；axios 直打 `http://localhost:8080/api/orders`（後端已開 CORS）。劇本：首頁 → 新增訂單 → 名詞小辭典。

名詞小辭典：`/docs/glossary.html`（導覽列／連結列最前，`nav-glossary`）；操作手冊按鈕 `nav-manual` 緊接其後。

規則：`EngineeringOS/eos-minimal/knowledge/new-project-docs-matrix.md` §機制 5；金樣 FinTechDemo（Vite）／TradingWebSocket（同埠）。