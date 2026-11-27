# 降維戰爭開發指引

## 本機開發

- 使用繁體中文溝通，操作步驟寫給程式設計初學者。
- 本專案的新增檔案、生成原圖、匯出成果及暫存檔一律建立在 `D:\game\降維戰爭-261125` 底下。執行工具前確認其實際寫入位置。若工具會自動寫入 C 槽且無法改指定 D 槽，改用可直接寫入 D 槽的方式。沒有可用替代方式時，暫停該步驟並告知使用者。
- 已使用 Node.js 24.13.0 和 npm 11.6.2 驗證。首次安裝或相依套件變更後，在專案根目錄執行 `npm.cmd ci`。
- 雙擊 `啟動遊戲測試.bat` 會啟動 Vite 並開啟預設瀏覽器。也可在專案根目錄執行 `npm.cmd run dev`，再開啟 `http://127.0.0.1:5173/`。
- 固定使用 `127.0.0.1:5173`。連接埠被占用時 Vite 會停止啟動。瀏覽器存檔依來源網址區隔，測試時請使用同一個網址。
- Vite 會在儲存程式碼後更新瀏覽器。部分改動會重新載入頁面，進行中的戰局可能重置。
- 開發伺服器的 `http://127.0.0.1:5173/?gm=1` 和[手機測試站 GM 入口](https://dimensional-war-mobile-261126.toastytarragon32.chatgpt.site/?gm=1)會在完成或跳過教學後顯示 GM 面板。GM 模式使用獨立的測試存檔。手機站使用 `npm.cmd run build:mobile-test`，正式發行使用 `npm.cmd run build`。
- 在伺服器視窗按 `Ctrl+C` 可停止。如看到 Windows 批次工作結束提示，輸入 `Y` 並按 Enter。也可直接關閉該視窗。
- 使用 `npm.cmd run build` 驗證正式建置。Windows 清理既有輸出的待解問題與暫用指令見 [版控與發布指引](VERSIONING.md)。`index.html` 透過 CDN 載入 Tailwind CSS 和 Google Fonts。

## 專案架構

- 內建 ImageGen 可先依工具預設將生成原圖存到 C 槽。出圖後，將採用的原圖複製到本專案的 D 槽資料夾，並在交付前核對。此例外僅適用內建 ImageGen 的自動存檔。

- `index.html` 與 `index.tsx` 是網頁與 React 入口。`App.tsx` 管理選單、遊戲流程與瀏覽器 `localStorage` 存檔。
- `GameContainer.tsx` 串接戰鬥畫面與遊戲迴圈。`useGameLoop.ts`、`useInputManager.ts` 和 `useEntityManager.ts` 管理畫面更新、輸入和遊戲物件。
- `engine*.ts` 處理物理、怪物與繪製。`logic*.ts` 負責行動、能力、碰撞、關卡和繪製流程。
- `constants.ts`、`types.ts`、`registryCharacters.ts` 和 `registryPowerups.ts` 定義遊戲資料。`TutorialSequence.tsx`、`GachaSystem.tsx`、`GMPanel.tsx`、`UIComponents.tsx` 和 `SpaceBackground.tsx` 提供教學、抽卡、管理工具與介面。`img/` 存放美術資源。
- 撰寫角色人物誌、生成三視圖或整理美術設定稿時，使用 [角色美術設定稿流程](character-design/skills/character-art-pipeline/SKILL.md)。
- 從已定稿的角色設定生成立繪時，使用 [角色立繪生成流程](character-design/skills/character-splash-art/SKILL.md)。`art-archive/` 僅供按需回顧，生成時請略過。
- 製作或細化頁面 UI 美術素材表、合併跨頁共用母稿，或規劃出圖批次時，使用 [UI 美術素材表流程](ui-proposal/skills/ui-art-asset-plan/SKILL.md)。

## UI 美術製作與驗收

- 生成新畫面或素材前，先讀 [降維戰爭 Design System](ui-proposal/DESIGN-SYSTEM.md)，沿用其參考優先順序、色彩語意和生成提示詞，再對照該頁核可的 UX 與概念圖。
- 以各頁核可概念圖和正式操作流程為準。先依[美術母稿與跨頁用法](ui-proposal/art-plan/index.html#art-production)拆出輪廓、材質與光效，盤點可共用項目，再用 ImageGen 製作需要的透明母稿或乾淨分層底圖。以主選單紅、藍、銀灰三色按鈕為實作範例。
- 固定高度橫框以三段切片保留端件，雙軸伸縮面板使用九宮格，角色卡保留等比裁切，全像立繪保留完整輪廓。記下切線、原點、淨空、出血、適用尺寸與對應狀態。按鈕文字、讀數、焦點、停用與真正的點擊範圍由程式控制；戰鬥素材以既有座標和碰撞資料掛接。
- 每批將正式素材、程式引用、生成依據和素材表一起提交。驗收須包含同狀態的概念與實裝對照、最窄引用頁、大字及低動態。列出仍有差距的項目，依素材表的完成條件驗收後再同步手機測試站。

## 修改規範

- 依使用者授權的範圍修改，沿用既有程式結構。發現範圍外的問題時，先告知使用者。
- 修改遊戲機制、平衡數值、介面、美術或存檔前，確認這些項目在使用者要求的範圍內。保留舊存檔的可讀性，避免清除使用者的瀏覽器資料。
- 修改後執行建置並從瀏覽器的正常入口試玩受影響的流程。回報已驗證的項目和仍有問題的部分。
- 每批完成且驗收過的遊戲改版都要同步到[既有手機測試站](https://dimensional-war-mobile-261126.toastytarragon32.chatgpt.site)，使用 [固定的測試站同步流程](VERSIONING.md#手機測試站同步)。交付時回報本機 Git 提交、Sites 版本與發布狀態。
