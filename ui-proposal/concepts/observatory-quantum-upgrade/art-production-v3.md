# 量子強化 v3 實裝素材

卡框沿用核可的斜角設計，直接疊在觀測站背景。文字、稀有度、目前等級和上限由遊戲資料帶入，整張卡可點。選取時只提亮原有卡面與框邊。一般動態有一次短暫泛光，低動態用固定亮度，兩者都接續原本的強化套用流程。

卡框使用 quantum-upgrade-card-frame.webp，960 × 180。四邊各切 48 px，畫面端件 15 CSS px。四角外側與中央透明，直段沿兩軸伸縮。先前的外視窗框、攻擊加速球與反射軌道保留在母稿作美術參考。

## 能力與插畫

對照 registryPowerups.ts 的實際數值。正式 WebP 置於專案 img，插畫右下對齊，最大占卡寬 47%。本批新件裁切並置中於 320 × 180 透明畫布。窄內容區收起插畫，讓文字完整換行。

| 卡片 | 正式檔案 | 畫面對應 |
| --- | --- | --- |
| 攻擊強化 | quantum-upgrade-attack.webp | 小球命中三角首領時的碎光 |
| 防禦強化 | quantum-upgrade-defense.webp | 盾面擋下三枚來彈 |
| 快速蓄能 | quantum-upgrade-charge.webp | 分段蓄力條與快進符號 |
| 冷卻縮減 | quantum-upgrade-recharge.webp | 球與回轉時鐘，表示重生等待縮短 |
| 相位偏移 | quantum-upgrade-invincibility.webp | 相位疊影護盾與時鐘，表示保護延長 |
| 反射擴張 | quantum-upgrade-paddle-width.webp | 擋板兩端箭頭向外，表示擊球外翼加寬 |
| 核心縮小 | quantum-upgrade-core-width.webp | 箭頭向中央受擊核心收攏，外翼維持 |
| 重型球體 | quantum-upgrade-ball-size.webp | 放大的單球與外側直徑標線 |
| 超量提升 | quantum-upgrade-burst.webp | 幾次短反彈後亮起爆裂星芒 |
| 緊急修復 | quantum-upgrade-heal.webp | 醫療十字與滿生命條 |
| 並行運算 | quantum-upgrade-multi.webp | 三顆同時在場的球，沿用原圖 |

使用內建 ImageGen 產製[效果母稿 A](upgrade-effect-masters-a.png)、[效果母稿 B](upgrade-effect-masters-b.png)與[首領命中母稿](upgrade-attack-impact-master.png)。A 採用防禦、蓄能、冷卻、相位與擴張。B 採用核心、球徑、爆裂與生命。並行運算沿用[第一批效果母稿](upgrade-effect-masters.png)。另保留[框線母稿](upgrade-frame-masters.png)和[生成提示詞](upgrade-effects-prompts.txt)。

驗收由正式出擊入口進戰鬥，再以 GM 開啟量子強化。390 × 844 分組核對 11 項卡片圖樣，另以 320 × 568、200% 字級及低動態檢查選取回饋與進入下一關。
