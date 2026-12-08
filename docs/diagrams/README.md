# 案例圖解

圖例與排版採 [diagram-design](https://github.com/cathrynlavery/diagram-design/tree/6b8ce869315da52c66f9b396fdaeeb0792281949) 的架構圖、泳道圖、判斷流程和時序圖規則，搭配本站既有色彩與系統字體。圖檔為獨立無外部依賴的 SVG。圖旁保留公開範圍與研究、提案或現場驗證的界線。

- `cases.txt` 每案有四列，依序為架構、作業、決策、時序。
- `flagships.txt` 為兩個旗艦產品補充平台層、資料紀錄和輸出元件。
- `methods.txt` 為部分研究與報告補充有並行處理路徑的方法圖。

改圖後從 repo 根目錄執行 `python3 scripts/build_case_diagrams.py`。產物在 `public/assets/projects/diagrams/`。同步核對中英文案例頁的目錄、圖說與替代文字。圖解來源與公開案例使用相同的邏輯層級。私有部署拓樸、客戶資料及未公開門檻只放在原工作區。

`python3 scripts/check_site.py` 會核對每組中英案例的四個圖種、順序、圖檔語言和可及性標籤。圖可點擊放大，在手機上亦可於圖框內橫向閱讀。
