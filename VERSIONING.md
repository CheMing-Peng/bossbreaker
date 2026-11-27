# 專案版控與美術封存

根目錄 Git 的主分支是 main。程式、套件鎖檔、正式立繪、人物誌、設定稿、整合素材表、修改計畫與可開啟的參考概念一起追蹤。替換正式素材時，將素材、程式引用和規格放在同一個提交。若封存素材變成遊戲或規格直接使用的檔案，先把交付檔放進受 Git 追蹤的素材目錄，再更新引用。

## 日常操作

1. 執行 git status 查看修改，確認提交只涵蓋本次變更。
2. 執行 npm.cmd run build，從正常遊戲入口確認受影響的流程。修改美術預覽時，另執行 node ui-proposal/build.mjs。
3. 用 git add 加入本次變更的指定檔案，再用 git diff --cached 檢查，最後執行 git commit -m "本次變更摘要"。
4. 通過建置和入口試玩後，才為發布里程碑加上版本標籤。使用 git tag 列出標籤，再用 git show <標籤> 查看對應版本。

node_modules、dist、本機快取與環境設定不入庫。此儲存庫目前僅在 D 槽，沒有設定遠端。原始碼的 Git 歷史和美術封存需要各自保留異地副本，才能在 D 槽故障時復原。

## 正式打包前待解

- [ ] 修復 Windows 上 Node.js 清除既有 `dist` 時中斷的問題。開發階段用 `npm.cmd run build -- --outDir .verify-versioning/當次的新目錄` 驗證完整壓縮建置。首次正式打包前，須對預設輸出目錄連跑兩次 `npm.cmd run build`，確認第二次能清除舊輸出並成功建置；通過後更新此項並加發布標籤。

## 封存索引

| 編號 | 本機封存 | 收錄內容 | SHA-256 |
| --- | --- | --- | --- |
| art-baseline-001 | version-archives/art-baseline-001.tar.gz | art-archive、video、character-design/保存用、character-design/立繪/候選、character-design/立繪/召喚頁畫風候選-v2 | 0A33D0B213839B495AC4CF6D3849ED3E3A83158DAE5CC504E1808539FA014EED |

資料夾原件仍可在原路徑使用。封存以專案相對路徑保存，可先用 tar.exe -tzf 查看，並用 Get-FileHash 驗證 SHA-256。復原時先解壓到 D 槽的空資料夾驗證，再取回所需檔案。更新時另存新編號並更新此索引，保留舊封存以對應既有 Git 版本。
