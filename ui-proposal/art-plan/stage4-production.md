# 階段四實裝素材與驗收

| 使用頁 | 正式素材 | 母稿與掛接 |
| --- | --- | --- |
| 角色檔案庫 | img/agent-archive.webp，850 × 1838 | [檔案庫母稿](../concepts/observatory-roster-text-only/archive-background-master.png)。中心等比滿版裁切，冷藍廊道的邊緣可裁，中央保留低對比。 |
| 召喚觀測站 | img/summon-observatory.webp，850 × 1842 | [觀測站母稿](../concepts/observatory-summon-text-only/summon-background-master.png)。中心等比滿版裁切。事件池保留紫光，標準池轉冷藍。 |
| 列表與結果卡 | registryCharacters.ts 的 fullArt | 同一正式立繪。檔案庫三欄近方卡，十連為兩欄橫卡，由上方臉部焦點裁切。單抽命中後直接進滿版立繪結果，整頁接受觸控與鍵盤確認。十連逐張以滿版立繪揭曉。兩種單一展示均在下方漸暗區沿用稀有度 CLASS 標章、置中角色名、分隔線與能力說明。確認及跳過使用共用三段光框，十連進度維持等寬讀數。文字超高時可在下方捲動。十連總覽沿用觀測站背景，前景列出十張結果。角色詳情的正式立繪固定滿版裁切，圖檔載入失敗回退角色圖示。 |
| 詳情與操作 | 既有共用框與藍色三段按鈕 | 資料框可跟隨文字延伸，操作目標至少 44 CSS px，狀態與浮層由程式控制。 |
| 觀測演出 | 戰鬥程式共用球芯 | 波形中心在 Canvas 高度約六分之一。蓄力以環形進度和聚攏光粒呈現。球從藍光開始，批次含 SR 漸變紫色，含 SSR 再由紫轉橘，發射保留蓄力末色。命中由接觸點向兩側傳遞波形，依本批最高稀有度分成冰藍雙環、紫紅三環與橘金五層衝擊波。以舊版高速射球與高稀有度的密集碎光為基準，飛行縮短至約 350 ms，按稀有度提高震幅、白熱核心與碎光數。SSR 另有全幅主波與星芒。單抽與十連個別立繪用一次分級曝光快速落位。低動態使用固定波形、無震動與拖尾、靜態命中光。 |

參考檔案庫 v2、薛丁格 SSR 身分與數據定格圖、標準與活動待機稿，以及正式立繪的單次和十連結果稿。隱藏卡以同一正式立繪灰階顯示限閱。角色詳情進場預設顯示合併後的角色資訊、戰績與突破。已解鎖角色的立繪固定滿版，資訊集中在畫面偏下。往下拖放手後整塊收起，往上拖放手後回到原位。戰績與係數共用一列，所有資訊隨面板一次收起或回位。限閱角色使用角色圖示和權限說明。觀測中的頂部餘額、切池與關閉控制會退場。付款和結果由 App 管理，池別在確認結果後保留。

## ImageGen 提示詞

### 檔案庫

Create one finished full-bleed portrait game environment background asset, aspect ratio 390:844. Scene: a cold navy orbital intelligence archive, symmetrical understated data wall geometry, vertical metallic wall ribs, small blue edge lights, soft center depth. Use the reference as palette and scene direction only. Deep navy low contrast, smoked glass, restrained highlights near edges, clean central reading area behind dynamically overlaid UI. No text, logos, portraits, characters, cards, labels, buttons, billboards or any drawn UI. No phone border. An empty background for the original sci-fi game Dimensional War.

### 召喚站

Create one finished full-bleed portrait game environment background asset, aspect ratio 390:844. Scene: a deep indigo and violet orbital quantum observatory, restrained purple halo over a circular observation platform in lower third, dark quiet center and corners. Use the reference as palette and scene direction only. Deep navy low contrast, smoked glass, restrained highlights near edges, clean central reading area behind dynamically overlaid UI. No text, logos, portraits, characters, cards, labels, buttons, billboards or any drawn UI. No phone border. An empty background for the original sci-fi game Dimensional War.

## 本機驗收

- 390 × 844 配合測試存檔確認十五張列表立繪、限閱、長分數及零星潛能。角色詳情的最新版採固定滿版立繪與合併資訊。一星升至三星時同步點與係數更新，三星為唯讀。詳情關閉後焦點回原卡。
- 390 × 844 走標準池單抽正常揭曉及十連跳過。360 × 640 與 500 × 700 走活動池單抽跳過及十連逐張揭曉。確認回原池、短按不發射、滿持有重複退鑽，以及餘額不足停用十連。
- 320 × 568、200% 字級、低動態及瀏覽器觸控模擬通過缺圖備援、詳情焦點循環、長按發射、跳過及結果末張可達。

蓄力和飛行球沿用戰鬥球的玻璃球芯、連擊升階光環和多軸電子軌道。召喚以蓄力代替連擊累積，R／SR／SSR 最高分別對應 2／4／5 階，保留藍、紫、橘金的稀有度漸變與既有撞擊揭曉節奏。

## 十連觀測波紋演出

- 近景使用 [露天發射場](../concepts/observatory-summon-states/ten-wave-assets-v2/launch-platform.png)，遠景使用 [長幅星空](../concepts/observatory-summon-states/ten-wave-assets-v2/deep-starfield.png)。發射場底邊與視窗對齊，中央發射座對齊球路。鏡頭上移時，星點以三種速度向下移動。
- 十連與單次共用程式繪製的球芯、蓄力變色、電子軌道與拖尾。蓄力依批次最高稀有度變色，尚未命中的波紋維持銀白。生成依據見 [場地與星空提示詞](../concepts/observatory-summon-states/ten-wave-assets-v2/imagegen-prompts.txt)。
- 十道波紋由 Canvas 繪製。蓄力只見上緣的第一道銀白波紋。球等速穿越，各道波紋以不同相位與速度起伏，按結果序列逐道命中，從接觸點向兩側傳光並短暫擴出光圈，波紋保留較亮的稀有度色。左右端點貼齊召喚畫面的左右邊緣，SSR 使用較大的三層金色光圈、接觸閃光與向外散開的碎光。單抽共用露天場地、球與命中特效，鏡頭固定，只顯示與十連第一道同高的波紋，命中後直接進單次結果。固定間距使第十道命中時十道已同框，淡金雙亮線對應 SSR。低動態略過鏡頭跟拍，直接呈現十道結果。波紋候選圖供質感參考。
- 驗收覆蓋 320×568、390×844 和 500×700，確認相鄰 SSR 各自成線，並檢查蓄力取消、波紋同框到第一張立繪、跳過揭曉與返回卡池。

## 抽卡立繪揭曉與結果稀有度改版計畫

本節記錄美術與實作規格。以 [SSR 星光台詞](../concepts/observatory-summon-states/ssr-quote-starlight-v1.png)、[掃描揭曉分鏡](../concepts/observatory-summon-states/portrait-wave-wipe-v2.png)、[穩定後的卡面光紋](../concepts/observatory-summon-states/portrait-wave-residue-v3.png) 及 [十抽稀有度總覽](../concepts/observatory-summon-states/ten-results-rarity-contrast-v1.png) 為同狀態對照。遮罩與殘光一律疊在完整正式立繪的前方。人物五官、主道具、原圖背景和裁切以目前實裝為準。概念圖的文字裝飾與框尺寸以本節的正式操作規格落地。

### 頁面用例與素材表

座標以當前展示區的 CSS 像素計算，比例座標從左上角起算。整頁先以 390×844 驗構圖，輪廓及特效以實際卡片矩形對位。以下尺寸及秒數是第一版製作值，可按同狀態對照微調。

| ID／畫面 | 美術與交付 | 錨點、裁切與程式行為 | 重現驗收 |
| --- | --- | --- | --- |
| Q1 · SSR 台詞星空 | **沿用** 長幅深空。**新繪 A1** 透明星爆母稿，冷暗星空中間以暖白細星芒、斷續金色圓弧和少量碎點做深度。 | 星空等比滿版，中央星爆錨定 (50%, 50%)，初版直徑約展示寬 1.15 倍，可在外緣裁切。星爆先亮再降至低亮，中央保留寬 84% 的暗讀區。程式置中排字，每句 1–2 行，完整顯示後約 1,000 ms 再接揭曉。台詞、粒子、淡出分層。 | 牛頓長句在 320 px 寬仍完整，星爆高光退開後字體清楚。逐張揭曉時只有當前 SSR 使用此畫面。 |
| P1 · 立繪揭曉掃描 | **沿用** 正式全幅立繪。**沿用程式繪製** 橫向光紋。 | 立繪與深藍遮罩共用同一裁切矩形。波鋒從 (0%, y) 到 (100%, y)，隨遮罩從上往下揭露，遮罩軟邊約 12–24 CSS px。R 冰藍單波、SR 淡紫雙波加短尾、SSR 金白主波加兩道細副波與局部碎光。初版揭露分別約 220／300／420 ms。 | 同一完整點陣圖做三階比較，檢查掃過時遮罩與前景光紋同高。以牛頓、薛丁格量子升級及缺圖備援比對。 |
| P2 · 立繪卡面殘光 | **新繪 A2** 透明細波與少量星芒共用母稿。既有稀有度、角色名、能力、進度與操作框沿用。 | 全幅立繪之上、資訊層之下。波紋橫跨左右邊緣，中心預設落在立繪可見區約 55–62%，依臉部焦點、關鍵道具與底部資訊實際高度微調。R 留一條冷藍細波，SR 留交錯雙紋，SSR 留金色主紋、副線與少數星芒。入場亮度降到穩定值後停留直至離開該張。動態只做慢速微光，點擊與焦點穿透特效層。 | 逐張停留比對概念稿。換張後只見當前角色的色層。以窄版和 200% 文字核對五官、能力及跳過都清楚。 |
| T1 · 十抽結果卡框 | **程式繪製** R 冰藍單線；**新繪 A3** SR 淡紫亮角通用框、**新繪 A4** SSR 淺金雙線加厚切角框。 | 兩欄結果格依抽取順序，卡片等尺寸，框貼每張卡外緣，角件固定大小、直段獨立延展，透明中央保留原肖像。右上標籤受卡框錨定，左下維持角色名與暗漸層。卡片為唯讀；僅清單捲動。圖與光效剪裁於卡片輪廓，卡與卡之間的間距保留可見。 | 用 0 SSR、1 SSR 和相鄰 2 SSR 三組結果驗收。相鄰金框各自閉合，重複角色按順序分開列，版面可捲到第十張。 |
| T2 · 十抽卡面局部光紋 | **共用 A2** 的下緣細波與星芒。R 用細框，SR 加底緣短淡紫波，SSR 加金線及左右遠離標籤的少量金色星芒。 | 以個別卡片矩形為界，SR 光紋約在卡面下方 12%，SSR 位於邊緣下方與角件內側。使用裁切或縮小獨立光紋，底部姓名帶優先，肖像眼睛與標籤周圍留淨空。總覽預設靜態保留稀有度辨識，視需要只播放一次很短的入場亮起。 | 同一張肖像套三階框看差距。用鄰接 SR／SSR 及 200% 字級檢查輪廓、文字和亮度。 |
| T3 · 總覽背景與操作 | **沿用** 召喚觀測站深藍紫底圖、銀藍或紫色共用三段按鈕與現行文字。 | 背景低於卡框亮度。確認結果保留底部安全區與至少 44 CSS px 觸控區，結果清單可垂直捲動。概念圖英文副標是美術示意，第一版以正式頁面現有「波函數收束」和「確認結果」為準。 | 320×568 可捲到第十張並按確認回原池；鍵盤焦點能到確認鍵。 |

### 母稿交付與切片

| 母稿 | 規格與出圖重點 |
| --- | --- |
| **A1 · 星爆透明板 ×1** | 1024×1024 起稿，PNG RGBA，中心原點 (0.5, 0.5)。透明外緣至少預留每邊 8%，不烘焙星空、文字或全幅遮罩。母稿保留暖白光絲、少量金色弧段和高光碎點，程式用透明度、局部遮罩和粒子決定爆開與留白。 |
| **A2 · 卡面殘光橫紋 ×1** | 約 2048×512，PNG RGBA。細絲和嵌在波上的星芒集中在中段，垂直透明留白供出血。兩端各預留可裁區，實際繪製向左右延伸到展示邊界；中心有效範圍用中性銀白細絲做母稿，程式調冰藍、淡紫、淺金。全頁與縮圖共用，縮圖利用局部裁切或混合強度。 |
| **A3 · SR 卡框 ×1** | 768×384 起稿，PNG RGBA，淡紫薄內線與兩枚對角亮角，使用九宮格，中央透明。初版角件切線離原圖四邊各 64 px，實際端點按出圖標記。小卡角件預計 12–16 CSS px，直段可伸縮，光暈限制在卡輪廓內。 |
| **A4 · SSR 卡框 ×1** | 與 A3 共用畫布和切線基準，暖金雙線、加厚斜角及短反光。框本體與動態亮度分開，中央透明。標籤底形、標籤文字和下緣星芒由程式與 A2 疊加。相鄰兩張仍須清楚看到各自金框。 |

初批新增 **4 件母稿**，既有正式立繪、背景與按鈕直接引用。R 細框、三階標籤、遮罩、掃描波鋒、可讀性漸層及所有互動由程式繪製。正式出圖記錄實測切線、原點、尺寸、透明與出血，然後在母稿旁附一張與概念同狀態的實裝截圖。

### 修改順序

1. **先試作最受限制的 SSR 總覽卡和共用橫紋。** 同批做 A4、A2，在 390×844 用「一張 SSR」及「兩張相鄰 SSR」的固定結果對照概念。先確定金色雙框、寬度、角件和暗底對比，再出 A3、A1。在窄卡驗證卡面殘光仍能留在姓名後方並維持閱讀。
2. **接入立繪遮罩與持續光紋。** 十抽沿用 [GachaSystem.tsx](../../GachaSystem.tsx) 的逐張結果，單抽沿用 [UIComponents.tsx](../../UIComponents.tsx) 的結果確認。單抽與十抽個別揭曉共用相同特效與稀有度參數。圖層由後往前為立繪、揭露遮罩、波鋒及殘光、底部資訊與操作。依每張的稀有度決定外觀。
3. **把 SSR 台詞接在每張 SSR 揭曉前。** 十抽由當前結果觸發，單抽在既有確認頁顯示前觸發。SSR 顯示次序為星爆、完整台詞停約 1 秒、掃描揭曉、卡面殘光；R／SR 直接掃描揭曉。十抽「跳過揭曉」會取消當前台詞及動畫後直接進總覽，避免未清除的計時回呼誤推進。一般點擊或按鍵等待立繪就緒才可推進。確定結果與保存仍由 [App.tsx](../../App.tsx) 原入口處理。台詞以 [registryCharacters.ts](../../registryCharacters.ts) 的正式角色 ID 對應，採用前一輪已列的六句候選；實作前以已確認文案為準。
4. **接入正式十抽總覽。** 在召喚結果格的現有唯讀卡片套用 A3／A4、標籤與 A2 局部光紋，先測 SSR 明顯程度，再調 SR 與 R 的亮度。聚焦框、確認按鈕、捲動容器和裁切仍以實際結果頁為準。
5. **驗收與同步。** 在 390×844 逐畫面對照，另測 320×568、360×640、500×700、200% 文字及低動態。低動態用靜態星芒、可讀台詞、快速淡入及穩定稀有度殘光。測首張／中間／末張 SSR、連續 SSR、無 SSR、單抽 SSR、點擊與鍵盤推進、跳過、末列捲動及返回原池。以正式建置和瀏覽器正常入口完成驗收後，按 [VERSIONING.md](../../VERSIONING.md#手機測試站同步) 同步既有測試站。

### 本批正式素材與掛接

| ID | 正式路徑 | 尺寸及掛接 |
| --- | --- | --- |
| A1 | [星爆](../../img/summon-quote-starburst.png) | 1254×1254 RGBA。以畫面中心為原點，靠透明度及等比外擴控制亮度。 |
| A2 | [卡面光紋](../../img/summon-reveal-wave.png) | 2172×724 RGBA。取透明度為遮罩，著色及高度依稀有度，縮圖版壓在下緣。 |
| A3 | [SR 亮角框](../../img/summon-result-frame-sr.png) | 1774×887 RGBA。九宮格四邊按原稿各切 11%，CSS 邊框寬 15 px，中央保留肖像。 |
| A4 | [SSR 金色雙框](../../img/summon-result-frame-ssr.png) | 1774×887 RGBA。同 SR 切片，雙線與加厚切角保留透明內面。 |

母稿由內建 ImageGen 製作，採用原圖已核對並存入 D 槽。提示詞見 [正式母稿生成紀錄](../concepts/observatory-summon-states/rarity-reveal-assets-prompts.txt)。
