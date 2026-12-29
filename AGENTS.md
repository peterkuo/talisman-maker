# talisman-maker 專案指南

- 專案名稱：`talisman-maker`（中文顯示名稱：**符籙產生器**；英文：**Talisman Maker**）。
- 地區分類：**(B/C) 文化創作與通用祈福工具**（非硬法規地區限定，公開清單不標記 `data-region`，支援全 18 語系）。
- 目標裝置：一般全裝置工具（行動裝置優先）。手機 `390×844` 首屏完整容納符紙預覽、情境範本、主字輸入與底部大拇指行動列；桌機採左右雙欄（左預覽、右完整客製欄）。
- 分享歸類（R053）：**成果／互動型**，分享按鈕置於主頁底部行動列（唯一主強調色按鈕「分享符圖」），並附可讀摘要與 PNG 圖檔。
- 靜音原則（R020）：「化符生效」燃燒儀式預設**完全靜音**，方便在辦公室、醫院或公共場合安心使用，且支援 `prefers-reduced-motion: reduce`。
- 離線與安全底線：嚴格零外部 CDN；所有紙紋、筆鋒、印章、燃燒動畫與 4 種 PNG 匯出（標準紙紋、透明底、9:16 桌布、A4 列印版）皆於本機 Canvas 生成，零上傳。
- 驗證指令：
  - `node tools/icons.mjs`（更新自繪符紙圖示）
  - `node tools/offline.mjs`（重建單檔離線版 `offline.html`）
  - `node --test tools/verify.mjs`（19 項基準與離線驗證）
  - `node ../webapp-kit/tools/stability-lint.mjs talisman-maker`
  - `node ../webapp-kit/tools/stability-smoke.mjs talisman-maker`
- 本專案遵守共用規範（[webapp-kit/AGENTS.md](../webapp-kit/AGENTS.md)）與備援快照 [docs/WEBAPP-RULES.md](docs/WEBAPP-RULES.md)。


維護「符紙與儀式感」前、送驗與交付前，先讀 [知識庫第一層](docs/KNOWLEDGE.md) 的 `keep-talisman-maker` 及原決議。依 [驗收索引](tools/test-profile.json) 與前版獨立封存比對。缺件、衝突或改變真人取捨時，暫停相關自動改寫及放行，保留原始證據。 執行 `node --test tests/constitution.test.mjs`。指紋異動須核對前一份獨立封存與取代授權，不得為使測試通過而重建。
