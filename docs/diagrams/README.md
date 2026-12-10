# 案例圖解

2026-12-10 起，案例圖解改為「依問題選圖」：每案至少一張核心圖，複雜案例最多三張，類型依案例要回答的問題決定（架構、泳道、判斷流程、時序、循環、資料模型、新舊對照等），不再固定四種。圖例與排版參考 [diagram-design](https://github.com/cathrynlavery/diagram-design/tree/6b8ce869315da52c66f9b396fdaeeb0792281949)，搭配本站紙色、墨色、單一綠色重點與系統字體；寬 960，桌面 1:1 顯示，窄螢幕在圖框內橫向捲動。圖檔為獨立、無外部依賴的 SVG。

- [`manifest.json`](manifest.json) 是圖解登錄表：每案的圖、類型、是否為核心圖、放在頁面哪一節（`system` 表示「系統架構與流程」段，`after_section` 表示接在該小節之後）、中英圖題與圖說、尺寸與檔名。專案列表輪播使用每案的核心圖。
- 圖稿正本是原工作區的自含 HTML（每張圖一檔，含中英兩個 SVG 與依據），由該處的匯出腳本產生 `public/assets/projects/diagrams/<slug>-<kind>-{zh-Hant,en}.svg`。匯出檔不手改；改圖先改正本再重新匯出，並同步 manifest、中英案例頁的圖說、替代文字與目錄。
- 已驗證、已上線、已驗收等狀態寫在圖說，不寫進圖內；圖內不放客戶名、內部代號、門檻值或部署拓樸。私有部署拓樸、客戶資料及未公開門檻只放在原工作區。
- 舊的四型版型產生器與輸入（`scripts/archive/build_case_diagrams.py`、`archive/cases.txt`、`archive/flagships.txt`、`archive/methods.txt`）只保留作歷史，不再執行。

`python3 scripts/check_site.py` 依 manifest 核對：每組中英案例至少一張核心圖、manifest 每張圖都在對應語言頁出現且只出現一次、中英成對、圖檔語言與可及性標籤（`role="img"`、title、desc、`xml:lang`）、替代文字，以及 `diagrams/` 目錄沒有缺檔或未登錄的孤兒檔。圖可點擊放大。
