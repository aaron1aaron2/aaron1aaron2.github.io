import {readdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

// Match reviewed phrases in visible text and descriptive metadata only.
const edits = [
  ["我從現場波形與設備運轉資料出發，分析振動與局部放電，檢查訊號品質、判讀異常型態，並說明哪些結論能支援維護判斷。", "我分析設備運轉時量到的振動和局部放電訊號，先確認資料是否可靠，再辨識異常，協助現場人員判斷哪些設備需要進一步檢查。"],
  ["I analyze vibration and partial discharge using field waveforms and equipment operating data. I check signal quality, interpret abnormal patterns, and explain which conclusions can inform maintenance decisions.", "I analyze vibration and partial discharge signals collected while equipment is running. I check the quality of the data, identify unusual patterns, and help maintenance teams decide which equipment needs a closer look."],
  ["我是 Harbor AI 2.0 工業智慧監控與出廠品質檢測的產品主開發者與負責人，主導演算法設計及實驗，也負責將分析方法整合到系統和現場作業。", "我主導 Harbor AI 2.0 工業智慧監控與出廠品質檢測兩項產品的開發，負責演算法設計與實驗，並把分析方法整合到軟體與現場作業流程。"],
  ["I lead development and own delivery for two Harbor AI 2.0 products: industrial monitoring and end-of-line quality inspection. I lead algorithm design and experiments and integrate the methods into software and field workflows.", "I lead development and delivery for two Harbor AI 2.0 products: industrial monitoring and end-of-line quality inspection. I design and test algorithms and integrate them into the software and the way teams use it on site."],
  ["從現場需求定義資料、流程和操作介面的規格，涵蓋設備監控及出廠品質檢測兩類產品。", "依設備監控和出廠檢測的使用需求，設計資料規格、操作流程與介面。"],
  ["Define data, workflow, and interface requirements for two distinct products: equipment monitoring and factory quality inspection.", "Design data specifications, workflows, and interfaces around how people monitor equipment and inspect it before shipment."],
  ["以產品與專案主責 Agent 協調開發，讓有權限的 Agent 從決策和驗證紀錄接手。", "讓負責產品與專案的 AI agent 分工協調開發，並留下決策和測試紀錄供後續接手。"],
  ["用可回查的需求、決策及測試紀錄協作開發，透過功能回歸測試與人工審查確認交付品質。", "讓 AI agent 分工開發，用需求、決策和測試紀錄交接，並透過回歸測試與人工審查確認交付品質。"],
  ["Product and project AI leads coordinate development. Shared decision and verification records let authorized agents pick up the work.", "Use AI agents to coordinate product and project work, with shared decision and test records so that authorized agents can pick up where others left off."],
  ["整理目前產品工作與過往研究、專題中使用的技術，實際應用與本人分工可見對應案例。", "各案例說明我怎麼使用這些技術，以及我在團隊中負責的工作。"],
  ["Technologies used in current product work and past research and projects. The linked cases show their application and my contribution.", "The linked projects show how I used these tools and what I contributed."],
  ["以統計與設備訊號分析複核資料品質、差異與異常，支援現場判斷。", "用統計方法和訊號分析檢查資料品質，比較不同運轉條件，協助現場人員判斷異常。"],
  ["建立資料流程、模型比較、消融與可解釋性分析，檢查方法的適用範圍。", "建立資料處理流程，並用模型比較、消融實驗和可解釋性分析確認方法的適用範圍。"],
  ["Build data pipelines, compare models and use ablation and explainability to assess where a method applies.", "Build data pipelines, compare models, and use ablation studies and model interpretation to see where a method works."],
  ["串接感測資料、排程、背景分析及結果保存，支援持續運作的產品流程。", "把感測資料、排程、背景分析和結果儲存串起來，讓分析能定期執行。"],
  ["Connect sensor data, scheduling, background analysis and stored results to support ongoing product workflows.", "Connect sensor data, job scheduling, background analysis, and result storage so analyses can run regularly."],
  ["整合資料檢索、診斷敘事、串流回覆與報告生成，保留可追溯的分析依據。", "把資料檢索、即時回覆和報告產出接起來，保留診斷所依據的數值與資料來源。"],
  ["Integrate retrieval, diagnostic narratives, streamed replies and report generation while preserving traceable analysis.", "Connect retrieval, streamed replies, and report generation while keeping the data and calculations behind each diagnosis available for review."],
  ["將作業規格轉為介面狀態、防錯檢核及端到端測試。", "依操作流程設計介面和防錯提示，再用端到端測試確認功能。"],
  ["Turn operating requirements into interface states, error-prevention checks and end-to-end tests.", "Design interfaces and safeguards around real tasks, then verify them with end-to-end tests."],
  ["以隔離分支、測試與可追溯紀錄協作開發，將專案知識留給後續維護。", "用獨立分支與測試協作開發，並保留決策和交付紀錄，方便後續維護。"],
  ["Collaborate through isolated branches, tests and traceable records, retaining project knowledge for maintenance.", "Use separate branches and tests to collaborate, and document decisions and releases so others can maintain the project."],
  ["捷運流量預測需將動態交通網路關係納入模型表示。", "這項研究讓模型考慮捷運路網的交通關係如何隨時間變化，再用來預測旅客流量。"],
  ["Metro flow forecasting needs model representations of dynamic transport relationships.", "The study models how relationships in the metro network change over time to forecast passenger flow."],
  ["旅客流量估計需表達隨時間變動的交通關係。", "這項研究用動態嵌入表達隨時間變動的交通關係，並用於估計旅客流量。"],
  ["Passenger flow estimation needs representations of time-varying transport relationships.", "The study uses dynamic embeddings to estimate passenger flow from transport relationships that change over time."],
  ["金融文章情感判讀需考慮詞彙及文章層次脈絡。", "這項研究同時考慮情感詞和整篇文章的脈絡，用來辨識金融文章的情緒。"],
  ["Financial sentiment analysis needs both vocabulary and article-level context.", "The study combines sentiment words with article-level context to classify the sentiment of financial articles."],
  ["以共同作者身分提供程式碼與技術支援；模型方法與實驗為團隊研究。", "我以共同作者身分提供程式碼與技術支援，模型方法和實驗由團隊共同完成。"],
  ["Provided code and technical support as a coauthor; the model methods and experiments were team research.", "I contributed code and technical support as a coauthor. The team developed the modeling methods and ran the experiments."],
  ["負責方法發想、資料處理、模型建構與實驗，與共同作者發表動態嵌入及旅客流量估計研究。", "我負責提出研究方法、處理資料、建立模型和執行實驗，並與共同作者發表研究成果。"],
  ["Handled method ideation, data processing, modeling and experiments for a coauthored study of dynamic embeddings and passenger flow estimation.", "I proposed the method, processed the data, built the model, and ran experiments for our study of dynamic embeddings and passenger flow."],
  ["負責文獻、問題定義、資料流程、模型建構與實驗，與共同作者發表論文；情緒標記由投資者提供。", "我負責整理文獻、定義問題、處理資料、建立模型和執行實驗，並與共同作者發表論文。情緒標記由投資者提供。"],
  ["Handled literature, problem definition, data processing, modeling and experiments with coauthors. Investors provided sentiment annotations.", "I reviewed the literature, defined the problem, processed the data, built the model, and ran experiments. We coauthored the paper, and investors provided the sentiment labels."],
  ["從兩個工業 AI 平台出發，依需求深入各產品功能、診斷方法或工程交付。也可按年份瀏覽完整案例。", "這裡收錄兩個工業 AI 產品的開發案例，也包括設備診斷、工程實務、研究與競賽。可按主題或年份瀏覽。"],
  ["Start with the two industrial AI platforms, then explore product capabilities, diagnostic methods or engineering delivery. You can also browse every case by year.", "Browse case studies from two industrial AI products, along with equipment diagnostics, engineering, research, and competitions. You can browse by topic or year."],
  ["工業監控追蹤在役設備，出廠檢測逐件判定待測物。", "工業監控追蹤運轉中的設備，出廠檢測則逐台檢查設備是否符合出廠標準。"],
  ["現場需要把持續回報的數值、告警與原始波形串起來：先找出需處理的設備，再追查事件、判讀趨勢、產出報表並留下處理紀錄。", "操作員需要看到設備持續回傳的數值，也要能從告警找到對應的原始波形。平台把這些資訊串在一起，讓人員查事件、看趨勢、產出報表並記錄處理結果。"],
  ["Field teams need to connect continuous readings, alarms and raw waveforms: identify equipment needing attention, investigate events, interpret trends, produce reports and retain handling records.", "Operators need to see live readings and find the raw waveforms behind an alert. The platform connects those records so teams can investigate events, review trends, generate reports, and log what they did."],
  ["2.0 已可獨立於 1.0 運作，並整合報告服務、平台派工與下載功能，持續推進產品開發及版本交付。", "2.0 已能獨立於 1.0 運作，使用者也能從平台啟動報告任務並下載結果。"],
  ["Version 2.0 operates independently of 1.0, with integrated report services, platform dispatch and downloads and continuing development and releases.", "Version 2.0 can run on its own. Users can start reporting jobs from the platform and download the results."],
  ["完成平台派工與服務情境驗證；現行產品文件已包含事件入口、分析結果及部分完成狀態，現場端到端運行仍依版本核驗。", "已完成平台任務串接與服務測試，產品文件也說明了如何開啟事件、查看結果和辨識資料未補齊的狀態。各版本在現場的完整流程仍須分別驗證。"],
  ["Completed platform dispatch and service-scenario validation. Current product documentation includes event entry points, results and partial-completion states; end-to-end field operation remains version-specific validation.", "Integrated job scheduling and tested the service. The product documentation now explains where to find events, results, and partial completion. Full operation on site still needs to be verified for each release."],
  ["成功執行與部分資料涵蓋可同時成立。", "分析可以完成，原始資料仍可能缺漏。"],
  ["將已驗證的診斷輸出接成可派工、重跑與查閱的報告服務，並維持數值與敘事一致。", "把已驗證的診斷結果整合成報告服務，讓使用者能啟動任務、重跑並查閱結果，文字說明也能對照原始數值。"],
  ["完成平台派工與下載整合。多設備與指定段落重產在原型驗證，現場完整流程仍待確認。", "使用者已能從平台啟動報告任務並下載結果。多設備處理與重新產生指定段落已在原型測試，現場的完整流程仍待確認。"],
  ["I owned the per-point inspection specification and design trade-offs, decided on first-sample confirmation after a field counterexample, and contributed to integration, testing and release review.", "I led the specification and design for per-point inspection. After testing a case where the first sample was defective, I added a confirmation step and helped with integration, testing, and release review."],
  ["我負責逐測點判定的規格與演算法取捨，依現場錄製反例決定首筆確認規則，並參與整合、實測與交付覆核。", "我負責各測點的判定規格和演算法設計。現場測試發現第一筆量測也可能是不良品，因此加入確認步驟，並參與整合、實測和交付審查。"],
  ["這次交付的成果是可以操作與回查的判定流程。", "操作員可以試算和確認設定，也能查到每次判定的依據。"],
  ["首筆錯誤被轉成畫面上可重現的複驗情境。", "我們把第一筆樣本是已知不良品的情況列為測試案例。"],
  ["新錄製可以顯示 AI 建議與待確認狀態。", "新樣本完成量測後，畫面會顯示 AI 建議和待確認的標記。"],
  ["避免整筆錄製好壞一起改。", "避免把同一筆量測中的其他正常測點一起標成不良。"],
  ["批次重標記先選擇資料範圍，再核對變動格與門檻差異。", "批次修改標記前，先選擇樣本範圍，再核對哪些標記和門檻會改變。"],
  ["版與門檻變更不能污染舊判定", "版與門檻變更後，仍保留舊判定"],
  ["基準不是錄完就成為良品", "先確認樣本，再納入良品基準"],
  ["保留追溯，也說清楚資料期限", "判定紀錄和原始資料各保留多久"],
  ["把層級過深的操作，收斂成三類核心介面", "把層級過深的操作簡化為三個主要介面"],
  ["讓操作防錯與品質判定各有檢核", "分開檢查操作流程和品質判定"],
  ["現場問題如何回到產品", "如何把現場問題帶回開發流程"],
  ["從首筆樣本確認、測點標記到判定建議試算。", "從確認第一筆樣本、標記各測點，到試算建議的判定條件。"],
  ["讓舊資料遷移能被查核", "如何核對舊資料是否正確移轉"],
  ["先界定資料由誰更新", "先確認新舊平台各自能更新哪些資料"],
  ["MQTT與HTTP：兩個層面的分工", "MQTT 與 HTTP 各自負責哪些資料"],
  ["分析能力的邏輯邊界與執行方式", "各項分析如何分工與執行"],
  ["將狀態轉移規則收斂到 2.0", "由 2.0 統一管理設備狀態如何更新"],
  ["建立遷移稽查", "建立資料移轉的檢查流程"],
  ["補正清單後重新驗證", "修正對應清單後再驗證"],
  ["現場複驗重點", "現場需要再確認的項目"],
  ["現場端到端運行仍依版本核驗", "仍須依版本確認現場的完整流程"],
  ["資料通道接收與收斂", "接收並整合不同通道的資料"],
  ["大檔分析不再綁住上傳請求", "上傳完成後，在背景分析大檔"],
  ["Data semantics", "How the data is represented"],
  ["data semantics", "how the data is represented"],
  ["AI 智慧標記", "AI 輔助標記"],
  ["AI-assisted smart labeling", "AI-assisted labeling"],
  ["逐測點標記", "各測點標記"],
  ["批次重標記", "批次修改標記"],
  ["指定段落重產", "重新產生指定段落"],
  ["指定段落重生", "重新產生指定段落"],
  ["指定段落重跑", "重新產生指定段落"],
  ["走查", "逐項檢查"],
  ["現場波形", "設備量測到的波形"],
  ["資料涵蓋情況", "資料涵蓋的時段"],
  ["波形涵蓋情況", "波形資料涵蓋的時段"],
  ["事件窗口", "事件時間範圍"],
  ["可回查", "可查閱"],
  ["限定原碼", "部分原始碼"],
  ["落庫", "寫入資料庫"],
  ["靜默改寫", "直接覆寫"],
  ["無法支援的推論", "目前資料不足以支持的結論"],
  ["配置驅動訓練", "透過設定檔管理訓練"],
  ["聲明驗證範圍", "說明驗證到哪一步"],
  ["資料鏈路與服務整合", "資料流程與服務整合"],
  ["振動事件鏈路（平台流程）", "振動事件分析流程"],
  ["新舊系統演進", "新舊系統銜接"],
  ["報告服務產品化", "診斷報告服務開發"],
  ["診斷報告產品化", "診斷報告服務整合"],
  ["實際產出", "完成的工作"],
  ["成果與驗證範圍", "成果與驗證"],
  ["方法與取捨", "做法與取捨"],
  ["控制流程的驗證與現場壽命準確度的校準分開追蹤。", "分別記錄門檻控制流程的測試與壽命估計在現場的校準進度。"],
  ["Answer execution success and data completeness separately", "Show job status and data completeness separately"],
  ["How diagnostic reporting became a service with dispatch, reruns and downloadable artifacts.", "I helped turn the diagnostic workflow into a reporting service users can launch from the platform, rerun, and use to download the resulting reports."],
  ["Gateway threshold OTA", "Remote threshold updates via gateway"],
  ["Model recommendations, platform adoption and Gateway dispatch", "Model recommendations, platform approval, and gateway rollout"],
  ["Handled method ideation", "Proposed the method"],
  ["method ideation", "method design"],
  ["role-specific documentation entry points", "documentation organized by audience"],
  ["Created searchable documentation entry points", "Built a searchable documentation site"],
  ["company-side technical documents", "technical documentation for my company"],
  ["company-side handover", "handoff to my company"],
  ["version integration", "consolidation of document revisions"],
  ["real-machine issues", "issues observed on physical equipment"],
  ["retaining project knowledge for maintenance", "leaving project records for the next maintainer"],
  ["Research contribution:", "Contribution:"],
  ["2026 workflow records", "2026 workflow notes"],
  ["2026 delivery collaboration records", "2026 delivery notes"],
  ["2026 diagnostics research and development records", "2026 diagnostic research and development"],
  ["2026 documentation system records", "2026 documentation development"],
  ["2026 reporting development records", "2026 reporting development"],
  ["2026 platform work records", "2026 platform development"],
  ["2026 proposal records", "2026 proposal"],
  ["2025 hackathon records", "2025 hackathon"],
  ["2026 proof-of-concept records", "2026 proof of concept"],
  ["Produced a formal Knowledge-Based Systems journal article in 2024.", "The team published the study in Knowledge-Based Systems in 2024."],
  ["Produced an IIAI AAI 2021 publication and Competitive Paper Award.", "We published the paper at IIAI AAI 2021, where it received a Competitive Paper Award."],
  ["Ask what the anomaly percentage divides by", "Which readings count toward the anomaly rate?"],
  ["Define supported inference before generating a report", "What can the data support before a report is written?"],
  ["Connect cross-service work to customer commitments", "Track work across services against customer commitments"],
  ["project explanations", "project documentation"],
  ["operational outcomes remain unvalidated", "its effect on bus operations has yet to be tested"],
  ["section-level regeneration", "regenerating individual sections"],
  ["field counterexample", "counterexample from on-site testing"],
  ["point-level QC", "quality checks for individual measurement points"],
  ["point-level labels", "labels for individual measurement points"],
  ["Per-point inspection and AI-assisted review", "Inspection by measurement point and AI-assisted review"],
  ["以產品及專案主責 Agent 協調並行工作，用共用檔案延續決策與證據，由人把關驗收與發布。", "我用 AI agent 分工處理產品規劃、開發和測試，並留下決策與驗證紀錄，供團隊接手和人工審查。"],
  ["Product and project lead agents coordinate parallel work, with shared decision and evidence files and human review of acceptance and release.", "I use AI agents to divide up product planning, development, and testing. The team keeps decision and test records for handoffs and human review."],
  ["如何呈現工具執行進度，並按受眾顯示知識來源。", "我設計聊天室的進度提示和來源引用，讓使用者知道助理正在做什麼，也能查看自己有權限閱讀的資料。"],
  ["How the chat interface shows tool progress and selects sources by audience.", "I designed progress updates and citations so users can see what the assistant is doing and inspect the sources they have permission to read."],
  ["如何把客戶的三項觀察轉成統計比較與現場補驗問題。", "我把客戶觀察到的三個電流差異轉成可檢驗的問題，再用統計分析找出哪些現象值得到現場確認。"],
  ["How three customer observations became statistical comparisons and field follow-up questions.", "I turned three customer observations about motor current into testable questions, then used statistics to identify which findings needed an on-site check."],
  ["如何用客戶承諾追蹤跨程式庫交付，並決定何時採納研究成果。", "我用客戶承諾追蹤跨程式庫的交付進度，也和實習生一起檢查研究結果何時能用於產品。"],
  ["How customer commitments guide delivery across repositories and when research is ready for product adoption.", "I tracked delivery across repositories against customer commitments and worked with interns to assess when their research was ready for product use."],
  ["如何追蹤補傳波形，分開表示分析狀態與資料完整性。", "局部放電分析可能在原始波形尚未補齊時完成。平台分別顯示分析進度和資料完整度，讓工程師知道結果涵蓋哪些資料。"],
  ["How late waveforms are tracked and job completion is reported separately from data coverage.", "Partial-discharge analysis can finish while some waveforms are still missing. The platform shows analysis status and data coverage separately so engineers can see what each result is based on."],
  ["將觀光需求按時間與地點分配，探索公車路線與班次。", "我按時間和地點估算觀光需求，據此探索東部地區的公車路線與班次。"],
  ["Allocating tourist demand by time and location to explore bus routes and schedules.", "I estimated tourist demand by time and location to explore bus routes and schedules in eastern Taiwan."],
  ["如何選取有決策價值的事件波形，批次分析並交接給工程師。", "我挑出值得深入追查的設備事件，批次處理對應波形，並把分析結果和資料交給現場工程師。"],
  ["How selected event waveforms were analyzed in batches and handed over to engineers.", "I selected equipment events for closer investigation, processed the corresponding waveforms in batches, and handed the results and data to field engineers."],
  ["從設備與感測器到排程、事件和分析服務的系統整合。", "平台整合設備與感測器資料，讓操作員從告警追查事件，並透過排程執行分析及產出報告。"],
  ["Platform integration from equipment and sensor data to scheduled jobs, events and analysis services.", "The platform brings equipment and sensor data together so operators can investigate alerts, schedule analyses, and generate reports."],
  ["在多鏡頭追蹤中斷時，用多張外觀比對接回人物片段。", "人物短暫離開鏡頭或被遮住時，系統會比對多張影像，嘗試接回同一人的追蹤紀錄。"],
  ["Linking a person’s track segments across camera interruptions using multiple appearance samples.", "When someone goes out of view or is briefly occluded, the system compares several images to reconnect their tracks."],
  ["如何依資料品質、運轉狀態與分母決定可以下哪一層結論。", "我先檢查資料品質、設備是否在運轉，以及異常比例以哪些資料為分母，再判斷能否辨識故障、評估嚴重度或估算剩餘壽命。"],
  ["How data quality, operating state and denominators determine which diagnostic claims the evidence supports.", "I check data quality, operating conditions, and how the anomaly rate is calculated before drawing conclusions about fault type, severity, or remaining life."],
  ["如何用計畫、工單和待測物組織逐件品質判定。", "同一套感測治具可檢測不同機型。量測計畫定義測點和基準，工單則保留每台設備的量測與判定紀錄。"],
  ["How plans, work orders and units organize end-of-line quality decisions.", "The same sensor fixture can inspect several equipment models. Measurement plans define the points and baselines, and work orders keep a record of measurements and decisions for each unit."],
  ["一台設備可以整台不合格，但只有部分測點異常。我把整台結果與逐點標記拆開，並設計 AI 建議、試算和人工確認流程。", "一台設備判定不合格時，可能只有部分測點異常。我把整台設備的判定和各測點的標記分開，並設計 AI 建議、試算與人工確認流程。"],
  ["A unit can fail even when only some measurement points show an anomaly. I separated unit-level decisions from point-level labels and designed a workflow for AI suggestions, preview and operator confirmation.", "When a unit fails inspection, only some measurement points may be abnormal. I separated the overall decision from individual point labels and designed a workflow for AI suggestions, previews, and operator confirmation."],
  ["如何讓手冊對應實際介面，並讓各角色查到同一版本的依據。", "我和團隊把操作手冊、測試紀錄和版本資訊連在一起，讓不同角色都能查到與當前版本對應的資料。"],
  ["How manuals are checked against the interface and different audiences find evidence for the same release.", "I helped connect manuals, test records, and release notes so different teams could find information for the version they were using."],
  ["說明如何用具投資者標記的金融文本驗證不同層次的語意特徵。", "我和共同作者用投資者標註的文章做實驗，比較情感詞和文章脈絡對金融文本分類的影響。"],
  ["How investor-labeled financial text was used to evaluate features at different levels of context.", "My coauthors and I used investor-labeled articles to compare how sentiment words and article-level context affect financial text classification."],
  ["以資料切分、消融、跨資料集測試和模型解釋評估碩論方法。", "我的碩士研究用 DNA 序列預測染色質交互作用，並透過消融實驗、兩種細胞資料的分別評估及模型解釋檢查方法的適用範圍。"],
  ["A thesis evaluated through data splits, ablations, separate evaluation on two cell types and interpretation.", "My thesis used DNA sequences to predict chromatin interactions. I used ablation studies, separate evaluation on two cell types, and model interpretation to examine when the method was reliable."],
  ["說明我參與發想、建模與實驗的動態嵌入旅運需求研究。", "這項研究用動態嵌入表達隨時間變動的交通關係，並以實驗檢查這些資訊能否幫助估計旅客流量。"],
  ["Passenger-demand research using dynamic embeddings, with my role in study design, modeling and experiments.", "We used dynamic embeddings to represent how transport relationships change over time, then tested whether that information could help estimate passenger flow."],
  ["以區域和時間單位組織交易資料，驗證 GMAN 在不動產預測的應用。", "團隊按地區和時間整理不動產交易資料，測試 GMAN 是否適合預測區域地價和交易量。"],
  ["Testing GMAN for real-estate forecasting with transaction records organized by region and time.", "Our team grouped property transactions by region and time to test whether GMAN could forecast local land prices and transaction volumes."],
  ["如何將診斷變成可派工、重跑、下載的報告服務。", "我把診斷流程整合成報告服務，讓使用者能從平台啟動分析、重新執行任務並下載結果。"],
  ["如何驗證模型建議，並分開閾值採用和設備端下發。", "我檢查剩餘使用壽命模型的假設，並把門檻建議、平台採用及設備套用拆成各自可驗證的步驟。"],
  ["How model recommendations are validated before threshold approval and rollout to devices.", "I reviewed the remaining-life model’s assumptions and separated threshold recommendations, approval in the platform, and rollout to devices into steps that could be verified individually."],
  ["比較智慧桿的三種應用方向，將場域與資料缺口轉成跨公司介面與可驗證的研發規格。", "我們比較三種智慧桿應用，並把現場條件和資料缺口寫進跨公司介面與研發驗證規格。"],
  ["Compared three smart-pole use cases and translated gaps in field access and data into interfaces and verifiable R&D requirements.", "We compared three smart-pole use cases and used gaps in site access and data availability to define interfaces and R&D validation criteria across companies."],
  ["以 Spark 叢集整合時序缺漏偵測、補值及儀表板展示。", "團隊用 Spark 偵測並補齊採集資料的缺漏，再用儀表板展示中斷後的資料如何恢復。"],
  ["A Spark cluster supporting time-series gap detection, recovery and a dashboard demonstration.", "Our team used Spark to detect and fill gaps in collected data and built a dashboard to show how the data recovered after an interruption."],
  ["把團隊的推薦模組整合到同一個 Telegram 使用流程。", "我把團隊的推薦模組整合進 Telegram 機器人，讓使用者從同一個介面查詢推薦並接收通知。"],
  ["Bringing the team's recommendation modules into one Telegram workflow.", "I brought the team's recommendation modules into one Telegram bot, where users could check recommendations and receive notifications."],
  ["把抽樣地址轉為訪區離散度與訪員路線規劃資料。", "我把抽樣地址和地點間距離整理成訪員路線，也用來估算訪區的分散程度和訪查成本。"],
  ["Turning sampled addresses into measures of survey-area dispersion and interviewer routes.", "I used sampled addresses and distances between locations to plan interviewer routes and estimate how spread out each survey area was and what it would cost to cover."],
  ["用人口需求與空間分布比較景點附近的防災資源。", "我們把人口分布、景點位置和防災設施放在同一張地圖上，觀察景點周邊的防災資源能服務哪些人。"],
  ["Comparing disaster-response resources around attractions using population needs and spatial distribution.", "We mapped population, tourist attractions, and disaster-response facilities together to see who the resources around each attraction could serve."],
  ["驗證一次授權、一案一位代辦及申請人確認的模擬流程。", "我們用模擬流程展示如何讓一位受託人代辦一項申請，送出前由申請人確認。"],
  ["A simulated workflow for single-use authorization, one delegate per case and applicant confirmation.", "Our demo shows how one delegate can submit a single application after the applicant reviews and confirms it."],
  ["說明如何利用動態捷運網路預測流量，以及我提供的程式與技術支援。", "研究團隊用動態捷運網路預測旅客流量。我以共同作者身分提供程式碼和技術支援。"],
  ["Dynamic metro-network forecasting and my contribution through code and technical support.", "Our team used a dynamic metro network to predict passenger flow. I contributed code and technical support as a coauthor."],
  ["如何用場域樣本核對診斷數值、適用條件與報告內容。", "我用現場量到的振動資料核對診斷數值，確認適用條件與報告可以支持的結論。"],
  ["How field samples were used to verify diagnostic values, valid conditions and report conclusions.", "I used on-site vibration measurements to verify diagnostic values and check when the results supported the conclusions in the report."],
  ["定性正面回饋", "正面回饋"],
  ["本人責任", "我負責的工作"],
  ["專案主責 Agent", "負責專案的 AI agent"],
  ["產品主責 Agent", "負責產品的 AI agent"],
  ["教導使用者操作", "帶使用者練習操作"],
  ["基準與檢測採不同目的；錄完需人工確認納入", "基準錄製與正式檢測的目的不同。錄製完成後，須由人員確認是否納入基準"],
  ["後續門檻與樣本調整不靜默改寫舊結果", "之後調整門檻或樣本時，系統會保留既有結果"],
  ["公開頁目前能確認的是功能交付及設計取捨。", "目前已完成上述功能交付，判定準確度仍在驗證。"],
  ["回頂端", "回到頂端"],
  ["現場通道以MQTT提供即時預覽、事件或喚醒通知，HTTP承接批次特徵／WAV、心跳取命令與回覆；預覽值與後續權威資料補送會收斂。平台內部的背景工作佇列是另一層，不等同MQTT broker。", "MQTT 傳送即時預覽、事件和喚醒通知。HTTP 負責批次上傳特徵與 WAV，設備也透過定期請求取得命令並回覆。完整資料補齊後，平台以正式上傳的資料為準。背景工作另由平台內部的佇列處理。"],
  ["預覽值與後續權威資料補送會收斂", "完整資料補齊後，以正式上傳的資料為準"],
  ["結果定義非同步接收的狀態、去重與進度對帳契約", "結果定義非同步接收的狀態、去重方式和進度核對規則"],
  ["進度對帳契約", "進度核對規則"],
  ["資料語意與驗證設計", "資料欄位定義與測試設計"],
  ["統計語意", "統計口徑"],
  ["用到達序追蹤新事件", "按接收先後追蹤新事件"],
  ["續掃位置", "接續掃描的位置"],
  ["跨工作線如何分工、驗證及交接", "不同工作如何分工、驗證和交接"],
  ["如何由主責 Agent 派工、整合與交接，並由人審查驗收與發布。", "了解 AI agent 如何分派工作、整理交付紀錄，以及人工如何驗收和審查發布。"],
  ["主責 Agent 收斂待決事項", "負責協調的 AI agent 整理尚待決定的事項"],
  ["可接續的紀錄", "可供交接的紀錄"],
  ["可接續的工作循環", "可交接的工作流程"],
  ["出廠檢測的 QC 交付分成決策與進度、判定功能、離線資料分析三條線", "出廠檢測的 QC 工作分為三部分：決策與進度、判定功能、離線資料分析"],
  ["保留中間產物與失敗處理", "保留分析的中間結果，並處理失敗狀態"],
  ["中間產物", "中間結果"],
  ["結果產物", "分析結果"],
  ["可追溯產物", "可查到來源的輸出檔案"],
  ["報表、排程與產物管理", "報表、排程與輸出檔案管理"],
  ["回查資料庫、實際產物及當輪執行紀錄", "核對資料庫、實際輸出和該次執行紀錄"],
  ["現場補驗", "到現場再確認"],
  ["先補資料缺口，再重算事件口徑", "補齊資料後，重新界定事件範圍"],
  ["事件口徑", "事件範圍"],
  ["分析口徑", "分析採用的資料與條件"],
  ["需重建統計口徑", "需要重新釐清統計條件"],
  ["正式引用體例", "正式引用格式"],
  ["文件結構檢查納入版本收斂", "檢查文件結構，再整合成最終版"],
  ["成果範圍為研發提案", "本次完成的工作止於研發提案"],
  ["將完整產品構想收斂成決賽範圍", "從產品構想選出決賽要展示的流程"],
  ["決賽講稿收斂為單次、一案、一位代辦", "決賽展示聚焦單次申請，由一位受託人代辦"],
  ["決賽收斂為單次協作與模擬回執", "決賽展示單次協作與模擬回執"],
  ["分析與系統由團隊分工並沿用範本。晉級決賽，不推為政策成效。", "團隊依範本分工完成分析與系統。這項成果是競賽作品，團隊晉級決賽。"],
  ["現地驗收", "現場驗收"],
  ["本人主責 ReID", "我負責人物再辨識（ReID）"],
  ["本人主責發想、規格與上台報告", "我負責發想主題、定義規格和上台簡報"],
  ["主責 Telegram Chatbot 架構、實作與部署", "負責 Telegram 機器人的架構、開發和部署"],
  ["資料充分性、運轉覆蓋及擬合信心", "資料是否足夠、是否涵蓋設備運轉時段，以及模型擬合的可信度"],
  ["作為可視降級條件", "作為降低診斷結論強度的條件，並在介面上說明原因"],
  ["完整真人問答仍有待驗項", "部分真實使用情境還需要驗證"],
  ["工具使用狀態", "工具執行狀態"],
  ["共同管理受眾邊界", "共同限制各類使用者可查閱的資料"],
  ["受眾標記缺漏時預設不提供給對外知識庫", "未標註適用對象的資料預設不會匯入對外知識庫"],
  ["如何把客戶的三項觀察轉成統計比較與現場補驗問題。", "將客戶觀察到的三個現象轉成統計比較，找出需要在現場再確認的問題。"],
  ["Cross-service task dispatch", "Assigning work across services"],
  ["job dispatch", "job scheduling"],
  ["data-handoff specification", "procedure for handing over data"],
  ["Decision scope", "What the results can support"],
  ["reporting artifacts", "report files"],
  ["release artifacts", "release files"],
  ["intermediate artifacts", "intermediate results"],
  ["supported inference", "conclusions the data can support"],
  ["field follow-up questions", "questions for on-site follow-up"],
  ["how customer commitments guide delivery", "how customer commitments shape delivery"],
  ["productized", "integrated into the product"],
  ["usage scope", "when it can be used"],
  ["item-by-item review overturned incorrect completion claims", "reviewing the items one by one identified work that had been marked complete too early"],
  ["primary agent", "lead agent"],
  ["single-use, one-case, one-helper", "one authorization, one application, and one delegate"]
];

const entities = {
  '&': ['&amp;', '&'],
  '"': ['&quot;', '&#34;', '"'],
  "'": ['&#39;', '&#x27;', '&apos;', "'"],
  '<': ['&lt;'],
  '>': ['&gt;'],
};
const escapePattern = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const escapedHtml = text => text.replace(/[&<>"']/g, character => entities[character][0]);
const editedText = new Map();
for (const [original, revised] of edits) {
  let forms = [''];
  for (const character of original) {
    forms = forms.flatMap(prefix => (entities[character] ?? [character]).map(form => prefix + form));
  }
  for (const form of forms) editedText.set(form, escapedHtml(revised));
}
const phrases = new RegExp([...editedText.keys()]
  .sort((left, right) => right.length - left.length)
  .map(escapePattern).join('|'), 'g');
const polish = text => text.replace(phrases, phrase => editedText.get(phrase));

export function polishCopy(page) {
  const html = page.replace('>按時間</button>', '>按年份</button>');
  return html.replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<[^>]*>|[^<]+/gi, segment => {
    if (/^<(?:!--|script\b|style\b)/i.test(segment)) return segment;
    if (/^<meta\b/i.test(segment) && !/\b(?:name|property)="(?:description|og:description|og:title)"/i.test(segment)) return segment;
    if (segment.startsWith('<')) {
      return segment.replace(/([\s](?:aria-label|alt|title|content)=")([^"]*)"/g,
        (_, opening, text) => opening + polish(text) + '"');
    }
    return polish(segment);
  });
}

const diagramEdits = new Map([
  ['現場補驗', '現場確認'],
  ['比較口徑', '比較條件'],
  ['事件口徑', '事件範圍'],
  ['中間產物', '中間結果'],
  ['分析產物', '分析結果'],
  ['衍生產物', '衍生檔案'],
  ['資料庫、產物與執行結果', '資料庫、輸出與執行結果'],
  ['可重跑節點與產物', '可重跑節點與輸出'],
  ['責任與產物', '責任與成果'],
  ['資料接收與收斂', '資料接收與整合'],
  ['指定段落重生', '指定段落重建'],
  ['場域資料', '現場資料'],
  ['場域驗證', '現場驗證'],
  ['場域可行性驗證', '現場可行性驗證'],
  ['場域振動分析的驗證路徑', '現場振動分析的驗證流程'],
]);
const diagramTerms = new RegExp([...diagramEdits.keys()].join('|'), 'g');

export async function polishDiagrams(folder) {
  const diagrams = join(folder, 'assets', 'projects');
  for (const name of await readdir(diagrams)) {
    if (!name.endsWith('.svg')) continue;
    const path = join(diagrams, name);
    const before = await readFile(path, 'utf8');
    const after = before.replace(/[^<>]+(?=<)/g, text => text.replace(diagramTerms, term => diagramEdits.get(term)));
    if (after !== before) await writeFile(path, after);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const folder = resolve(process.argv[2] ?? 'public');
  let changed = 0;
  for (const name of await readdir(folder)) {
    if (!name.endsWith('.html')) continue;
    const path = join(folder, name);
    const before = await readFile(path, 'utf8');
    const after = polishCopy(before);
    if (after === before) continue;
    await writeFile(path, after);
    changed++;
  }
  await polishDiagrams(folder);
  console.log(`Polished copy on ${changed} HTML pages.`);
}
