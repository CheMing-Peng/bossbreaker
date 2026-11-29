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
- [銀白觀測球](../concepts/observatory-summon-states/ten-wave-assets-v1/observation-orb.png) 以可見外殼為半徑，電子軌道在球圖前後分段繪製。蓄力只改變球體與軌道層數。生成依據見 [場地與星空提示詞](../concepts/observatory-summon-states/ten-wave-assets-v2/imagegen-prompts.txt) 與 [球體提示詞](../concepts/observatory-summon-states/ten-wave-assets-v1/imagegen-prompts.txt)。
- 十道波紋由 Canvas 繪製。蓄力只見第一道銀白波紋。按結果序列逐道命中，從接觸點向兩側傳光。第十道命中後收束為十道同框，淡金雙亮線對應 SSR。低動態略過鏡頭跟拍，直接呈現十道結果。波紋候選圖供質感參考。
- 驗收覆蓋 320×568、390×844 和 500×700，確認相鄰 SSR 各自成線，並檢查蓄力取消、波紋同框到第一張立繪、跳過揭曉與返回卡池。
