# 降維戰爭 Design System

供 UI 概念稿、獨立素材生成與遊戲實裝共同使用。全案以深藍太空、冷色儀器、斜角面板和局部光邊為基底。先決定玩家此刻要看見什麼，再分配光、色與材質。跨頁差異來自場景用途、照明方向和主要訊號，共用件延續同一套輪廓與狀態語意。

## 1. 參考圖各自負責什麼

| 要決定的內容 | 優先依據 | 採用範圍 |
| --- | --- | --- |
| 共用按鈕、字標、星場底景 | 正式紅、藍、銀灰框、正式字標、星雲中層 | 以正式資產校準材質與明暗。需要更換時先驗收共用情境。 [藍框](../img/menu-button-blue.png) · [紅框](../img/menu-button-red.png) · [銀灰框](../img/menu-button-silver.png) · [字標](../img/menu-wordmark.png) · [星雲](../img/space-nebula-middle.png) |
| 角色版本與造型 | 人物誌、核可設定稿、正式立繪 | 生成新立繪時依人物誌和設定稿保留角色身分，可重新安排姿勢。畫面與卡片實裝直接引用正式立繪和正確版本 ID。 [人物誌](../character-design/人物誌/總覽.md) · [正式立繪登錄](../registryCharacters.ts) |
| 頁面構圖、景深與演出 | 各頁核可概念稿與素材表 | 採用該頁的構圖、材質重點和狀態。共用件以本指引校對，概念圖中示意文字、數值與操作位置以正式 UX 和程式為準。 [素材表](art-plan/index.html) |
| 技術尺寸、狀態與操作 | 現行程式、頁面 UX、手機驗收矩陣 | 程式決定資料與碰撞。核可 UX 決定此次要調整的互動。生成時須保留控件、讀數與狀態所需的空間。 [手機驗收矩陣](art-plan/index.html#mobile-matrix) |

每批選一張同狀態的頁面核可稿，再搭配一組正式共用資產。各參考只負責其指定用途。歷史稿保留作演進紀錄，風格決策以當前核可稿和本指引為準。若要改變共用材質或顏色語意，先更新此指引與素材表，再同步各引用頁。

## 2. 色彩與發光

色值是取樣與比對基準。前景仍依底圖明暗校對可讀性，材質可在對應色域內變化。

| 用途 | 基準色 | 使用方式 |
| --- | --- | --- |
| 深空與遠景 | `#020617`、`#061225`、`#132E54` | 大面積暗底、深藍漸層與星雲深度。背景的亮度低於操作、角色臉部和戰鬥讀數。 |
| 面板與框線 | `#0A1829`、`#16324B`、`#294E78`、`#80B7EE` | 深色內面配冷藍邊。高光集中在端件、轉角和短段接縫，長邊保留細線。 |
| 主文字與說明 | `#EDF4FF`、`#C8D8EA` | 中文標題、角色名與關鍵數值用亮白。說明用低一階的灰藍，背景複雜時用獨立暗底提高對比。 |
| 焦點與可用訊號 | `#67E8F9`、`#A5D6FF` | 青白焦點與藍色一般入口。保留清楚的邊線、文字或圖示，一次亮出主要操作。 |
| 出擊、警示與躍遷 | `#FF8A87`、`#C33F45`，以及正式銀灰母稿 | 紅色屬出擊、核可的危險操作及戰鬥警示。主選單選中卡的紅邊表示選角焦點。出擊後切換銀灰躍遷框並停用重複操作。 |
| 稀有度與活動色 | R 冷藍 `#B6DDFF`、SR 淡紫 `#D6BEFF`、SSR 淺金 `#FFDFA3` | 稀有度明示 R／SR／SSR。召喚活動可用紫色作局部主光。稀有度與池別分別由讀數、標籤和圖示區分。 |
| 劇情與確認層 | `#0B1523`、`#425772`、`#95D6FF`、`#E9C48B` | 低對比深靛藍面板，系統說話者用冷青，角色標籤可用暖金。確認框兩鍵維持同色系，以明度區分。 |

## 3. 形狀、材質與文字

- **操作框**採直線和切角，金屬端件、深色內面、薄雙層光邊。可伸縮區保持均勻材質，點陣、電路蝕刻和強高光集中在端件或外三分之一。橫向控制用三段切片。雙軸變化的面板用九宮格，將角件、直段與中央分開。
- **卡片與資料框**以一致的輪廓包住內容。卡片的主要辨識順序是立繪、名字、稀有度或狀態。資訊欄的分隔線與光暈低於可操作邊界。唯讀框的亮度低於操作框。限閱卡依 UX 套用遮罩與標籤，角色詳情的全像段顯示完整立繪。
- **文字**保留正式中文名稱，英文字用於既有副標與技術讀數。字標採正式銀白金屬圖，保留語意名稱及缺圖文字。數字、價格、台詞、選項與提示由程式排版。立繪和背景維持獨立，使字級可放大、內容可折行。
- **字體**用 Noto Sans TC 排介面、角色名與說明，Oxanium 排稀有度、價格及戰鬥讀數，Noto Serif TC 排 SSR 名言與劇情。用手機窄版驗證長名字、最寬稀有度與 NEW 的間距，以及名言折行。
- **圖示**用單純的輪廓和同一級的線寬。相同行為跨頁沿用同一圖示。焦點、停用、選取、危險與加密以輪廓、讀數、標籤或圖示和顏色共同表達。
- **戰鬥擋板**以斜角及平直接球邊維持一致的外形。常態的純擊球區是青藍半透明投影，透出網格及場景，對應敵彈可穿過外翼的判定。中央受擊核心以金屬切片和淡紫內框呈現實體。受傷後短暫無敵以明亮紫光集中在核心，爆裂時高彩金橙護面覆蓋整段外軌，與整段擋彈對位。低動態使用穩定光暈辨識保護狀態。 [擋板素材表](art-plan/index.html#paddle)
- **戰鬥訊號**以形狀和材質區分。生命用心形與薄荷綠填量，低血量用珊瑚紅。球槽使用亮青實填、冰藍進度和暗底細框對應三態。玩家實球有冷白高光，臨時球用雙環輪廓。敵彈是暖紅菱芯，反射彈是金色箭鏃。 [戰鬥訊號素材表](art-plan/index.html#battle-space-review)

## 4. 各頁可以變化的地方

| 頁面 | 場景與主要焦點 | 跨頁一致的部分 |
| --- | --- | --- |
| 劇情、主選單與出擊 | 劇情尾聲、選單與出擊使用同一個全幅星場。標題、正式立繪與出擊依序吸引目光。躍遷使用冷藍白高速星流、清楚的消失點與銀灰忙碌狀態。 | 遠、中、近景和獨立星光維持分層，對話或確認層不改變底景。 [選單待機](concepts/observatory-starfield-sequence/02-menu-idle-v3.png) · [出擊](concepts/observatory-starfield-sequence/03-menu-warp-v3.png) · [回顧確認](concepts/observatory-story-review/story-review-confirm-v3.png) |
| 戰鬥與教學 | 全幅深空由深藍遠景、銀藍星雲與兩側近霧組成，低亮星點以三種深度向下流動。教學先揭露星光，網格與擋板接續亮起。 | 選單與戰鬥共用星雲母稿和冷藍色域。左上關卡、循環和底部分數以冷色等寬讀數呈現。球芯、敵彈與危險訊號的亮度高於背景。 [戰場元件參考](concepts/observatory-battle-revised/paddle-and-walls.png) · [球槽](concepts/observatory-battle-revised/ball-slot-recharge.png) |
| 召喚與揭曉 | 觀測台、活動角色與事件光源可加強紫色。單次與十連結果的卡面用正式立繪等比滿版，按各自比例選焦。 | 頂部操作與底部讀數使用共用控制語言。池別和價格為程式狀態，觀測球、波形、閃光和遮罩分層。 [召喚](concepts/observatory-summon-text-only/summon-event-idle-v1.png) · [十連結果](concepts/observatory-summon-states/05-ten-results-portraits-v2.png) |
| 角色檔案與詳情 | 清單維持肖像卡和檔案庫景深。詳情保留身分與數據的閱讀順序，全像段以立繪本身為焦點，限閱沿用相同世界觀。 | 角色版本、稀有度、影像裁切和面板材質沿用共用規則。 [角色列表](concepts/observatory-roster-text-only/roster-portraits-v2.png) · [身分中心](concepts/observatory-roster-detail/schrodinger-ssr-identity-v1.png) · [數據檔案](concepts/observatory-roster-detail/schrodinger-ssr-data-archive-v1.png) |
| 強化、暫停與結算 | 前景讀數和決策優先。暫停框採霧面低對比，結算保留戰場與敵方延續演出，量子強化以卡片內容為主。 | 使用低調暗罩與同組深藍面材，停用或選取按規格顯示。 [量子強化](concepts/observatory-quantum-upgrade/quantum-upgrade-v1.png) · [暫停／中斷](concepts/observatory-mission-interrupt/mission-interrupt-v1.png) · [任務失敗](concepts/observatory-mission-failure/mission-failure-battle-v2.png) |

## 5. 生成工作流

1. 確認目標頁、狀態、輸出尺寸與既有共用件。整頁概念採同狀態的版型參考，獨立素材採最接近的正式材質母稿。以再利用既有母稿為優先，必要時才生成新件。
2. 以固定風格段搭配本批任務段。提示詞標明每張參考圖負責的特徵。整頁概念可以示意正式版位；量產時一次聚焦一個可獨立交付的素材，保留透明區、切線、出血和程式疊層的淨空。
3. 先驗收一件已知參考最清楚的樣本。和正式資產並排檢查材質、色域與形狀，確認後再以同一提示和同一組參考延伸。下一輪列出要改的一至兩個差異，延續已通過的條件。
4. 將採用檔案放進 D 槽專案。素材表記下參考圖、提示詞、版本、正式路徑、透明範圍、切線或原點、適用狀態與限制。生成的光暈、煙霧、拖尾可有出血，點擊區和碰撞沿用程式邏輯尺寸。

### 可重用提示詞

以下固定段可直接帶入 ImageGen，再接上任務段。

```text
Art direction for Dimensional War: deep navy observatory science fiction.
Cold blue instruments, smoked indigo glass, brushed blue steel, clean
chamfered silhouettes, thin double edge lighting and restrained cyan-white
highlights. Concentrate detail along the outer edges. Keep the content
zone visually quiet and preserve a clear hierarchy of focal points.
Follow palette semantics from the design system. Asset renders keep text,
numbers, icons, interaction states and animated particles in separate layers.
Use the approved references only for the roles specified below.

Task
Deliverable: [one named asset or one screen concept]
Target screen and state: [page / state]
Reference roles: [file / material, silhouette, framing or composition]
Keep consistent: [base palette and shared materials to preserve]
Specific variant: [what may change on this page and state]
Layer and crop: [target ratio, alpha, safe content region, anchor and bleed]
Production separation: [layers provided by code or separate assets]
```

例如階段 2 的擋板端件可參考正式藍色按鈕的霧藍金屬和冷白短高光，外形取自戰鬥修訂稿。任務段指定獨立端件、透明背景、與中央接球面接合的平直端，並把受擊核心、火花與碰撞範圍留給各自的圖層和程式。

## 6. 驗收與維護

- 先在 **390×844** 比對概念和實裝的同一狀態，檢查色域、輪廓、材質密度、焦點與亮度。再測 320×568、360×640、430×932 大字、500×700 及手機安全區。按鈕的目標點擊區至少 44 CSS px，驗收光暈出血與點擊範圍。 [完整驗收矩陣](art-plan/index.html#mobile-matrix)
- 共用件要測最窄引用頁和最長文字，檢查正常、選取、焦點、停用與缺圖備援。動態版和低動態版都要保留操作結果與戰鬥警示。全幅背景測極端位移與切場，確保景層無接縫、遮罩無殘留。
- 記錄已對齊、待調整與核可差異。確認畫面樣式和狀態均通過，才將素材標記為正式共用件。共用規則變更時，同步更新本指引、素材表及受影響頁的驗收紀錄。 [共用素材索引](art-plan/index.html#art-production)
