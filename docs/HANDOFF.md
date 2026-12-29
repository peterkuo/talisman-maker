# 專案交接（talisman-maker）

## v004 · 符紙與儀式感（定案追溯）

只補定案依據與驗收索引，未變更產品。見 [知識庫第一層](KNOWLEDGE.md) 的 `keep-talisman-maker` 與 [驗收範圍](../tools/test-profile.json)。相關修改先對照原例、邊界和恢復步驟。裝置能力另驗，索引不代表實機通過。


## 目標與使用情境
- **核心賣點**：外觀維持正統黃表紙／硃砂／古宣紙與書法筆鋒的高儀式感，內容可搞笑發洩（小人退散、Bug 退散、加班退散）也可真摯祝福（開刀平安、考試順利、出入平安）；可一鍵分享高解析符圖給朋友，或現場觸發靜音「化符生效」燃燒儀式。
- **地區分類**：文化創作工具（非硬法規地區限定，不標 `data-region`），完整支援 18 語系。

## 使用者已確認的偏好、專案例外及原因
- **2026-12-27 `v003` 傳統符紋語彙分流＋符籙結構小知識**：依三大情境對應真正有文化含義的道教符紋語彙——發洩退散採雷部「雨字頭」＋雷篆＋「罡」字方框包「正」符膽＋「鬼」字收煞大勾；祈福平安採「日月並照」＋祥雲回紋＋「安」字護心符膽＋雙雲托座；好運加持採「北斗七星・魁星踢斗」勺形連珠＋如意捲雲＋聚氣渦旋＋踢斗高升挑鋒；並於「？」新增可收折的 18 語系「符籙結構小知識」（`<details id="loreDetails">`）。
- **2026-12-27 `v002` 符紋密度大升級**：依使用者回饋（「圖案太單純，沒有畫來畫去的感覺」），重寫 Canvas 筆鋒引擎為 Catmull-Rom 平滑毛筆＋飛白分叉；符頭升級為大寶蓋＋三清三勾＋日月雙點＋圓形敕印；符身加入一筆貫穿的連綿草篆捲筆、左右依附框邊的符耳與不對稱七星連珠，主祈願字加微弱紙色外暈保持遠看滿符、近看清晰；符膽升級為多圈急轉渦旋＋十字鎮煞＋閃電符腳，並於「紙墨與印章」新增 3 段「符紋密度」（傳統滿符［預設］／適中／極簡）18 語系選項。
- **不採手寫加筆（v1）**：避免手機觸控捲動衝突，專注程序化紙紋、筆鋒飛白、化符特效與多規格匯出。
- **靜音燃燒（R020）**：預設純視覺無聲，不打擾辦公室、醫院等安靜場合，且不破壞原稿（可隨時還原此符或再燒一次）。
- **捷徑評估**：支援非私人配方 URL Fragment（`#p=&h=&s=&cat=`），不提供 Siri 捷徑與多份安裝教學。
- **R042 白名單延伸**：`tools/verify.mjs` 與 `tools/history.mjs` 均將 `#moreApps`（精確 `https://peterkuo.github.io/webApps/`）與 `#feedback` 列入離線連結白名單。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js` / `locales.js`：主介面、Canvas 程序化繪圖與化符引擎、4 種 PNG 匯出與 18 語系翻譯。
- `site.js` / `download.js` / `versions.js` / `sw.js` / `version.js`：沿用 `webapp-kit` 雙快取、手動更新、離線下載與 GoatCounter（`/talisman-maker/`）。
- 資料保存：`localStorage` 鍵 `talisman-maker.state.v1`（含 `schemaVersion: 1`，全包 `try/catch`）與 `talisman-maker.language`。
- 當前版號：`v003`（本機已驗收，待使用者確認 git & gh；前版 `v001` 已封存於 `history/`，`v002` 將於下次發布自動封存）。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/offline.mjs` 產出 `offline.html`（已通過 `verify.mjs` 與 `stability-smoke.mjs` `file://` 實開檢查）。
- 100% 自製程式與自繪 PNG 圖示（`tools/icons.mjs`），MIT License，署名 `TaiOne`。

## 本次更新的通用偏好與範本同步狀態
- 以最新版 `webapp-kit` 範本建立，`.webapp-kit` 基準完整保留。
- 對齊 `docs/TASTE.md`（零 emoji 主控件、80/20 首屏克制、R053 分享放主頁、R098 Top Layer Toast、R100 語系收進「？」頂端）。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- **本機 Local 清單（`webApps.html`）**：已執行 `catalog.mjs --add` 與 `--refresh` 登記。
- **GitHub 建倉／Pages／公開目錄（`webApps`）**：**待由「GH 發布員」單線排隊執行**（本對話已完成本機驗收與 `git commit`，未爭搶 `gh repo create` 或空等 `gh-throttle`）。
  - 預期遠端：`https://github.com/peterkuo/talisman-maker`（Public，`main` 根目錄啟用 Pages）
  - 預期正式網址：`https://peterkuo.github.io/talisman-maker/`
  - GitHub About：`Craft traditional paper talismans for playful venting or heartfelt blessings, burn to activate, or export & share offline.`
  - `tools/directory-names.json`：18 語系已全數填妥並通過 `validateDirectoryNames`。

## 本機預覽、測試、建置及發布指令
```powershell
Set-Location C:\projects\webApp\talisman-maker
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 分支：`main`（本機已提交完稿，尚未綁定遠端，交由 GH 發布員統一建倉推送與投遞 `directory-queue`）。
- Pages 來源：`main` 根目錄；正式網址：`https://peterkuo.github.io/talisman-maker/`。

## 如何查核線上版本與本機待發布內容
- 發布完成後以 `git rev-parse HEAD` 比對 `git ls-remote origin refs/heads/main`，並核對 `https://peterkuo.github.io/talisman-maker/version.js` 顯示 `v001`。

## 統計、搜尋驗證及索引狀態
- GoatCounter 端點 `https://taione.goatcounter.com/count?p=/talisman-maker/&t=talisman-maker` 已接入 `site.js` 並通過 `verify.mjs` 模擬檢查；線上收錄待首次發布後確認。

## 已測項目與結果、實機待測項目
- `node --test tools/verify.mjs`：**19/19 PASS**（含 18 語系、離線單檔、SW、GoatCounter、孤兒控件、目錄 18 語名稱）。
- `webapp-kit/tools/stability-lint.mjs talisman-maker`：**PASS（0 error, 0 warn）**。
- `webapp-kit/tools/stability-smoke.mjs talisman-maker`：**PASS（5/5 gates）**。
- Headless Edge CDP 功能實測（`390×844`）：首屏零水平溢位、底部行動列落在 `832/844px` 內；切換「祈福平安」→「開刀平安」、換筆鋒、2.3s 化符燃燒動畫→朱印完成態、還原此符、匯出選單皆通過。
- **實機待測**：iOS Safari / Android Chrome 原生 `navigator.share({ files })` 分享選單與加入主畫面圖示實機手感。

## 已知限制與下一步
- 本機文字依作業系統內建楷／宋字體渲染，不同裝置字形略有差異，均以多層墨韻與飛白紋理調和。
- 下一步：由「GH 發布員」完成首次 GitHub 建倉、推送、Pages 啟用與公開目錄收錄；未來視實測回饋決定是否新增更多符頭或進階印章自訂字。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-26T09:37:01.865Z
- **GitHub 儲存庫**：https://github.com/peterkuo/talisman-maker（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/talisman-maker/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs talisman-maker --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v004): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
