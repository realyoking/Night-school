# 夜校 Night School — GitHub Pages 版（免費，唔使 Firebase Storage / Pro plan）

遊戲檔案同全部 3D 模型都放喺 GitHub Pages，模型用相對路徑 `assets/models/` 載入。
**唔使上載任何嘢去 Firebase Storage，唔使 Blaze / Pro plan。**
Firebase 只用免費嘅 Authentication + Realtime Database（登入／多人／雲端存檔）；
連唔到 Firebase 嗰陣遊戲會自動用本機帳戶，單人照玩。

## 上載步驟（照做就得）

1. 去 GitHub → 右上角 **+** → **New repository**
   - Repository name：`night-school`
   - 揀 **Public**（GitHub Pages 免費版要用 Public）
   - 唔好剔「Add a README file」→ **Create repository**
2. 解壓 `Night-School-GitHub.zip`，將入面**全部內容**上載去 repo：
   - `index.html`
   - `README.md`
   - `assets/` 整個資料夾（入面有 `three.min.js`、`key-art.jpg` 同 `models/` 83 個模型檔）
   - 方法：repo 頁面 → **Add file → Upload files** → 將檔案同 `assets` 資料夾一齊拖入去 → **Commit changes**
   - ⚠️ 結構要啱：`index.html` 喺最外層，模型喺 `assets/models/` 入面，唔好多一層資料夾包住。
3. 開 GitHub Pages：repo → **Settings → Pages**
   - Source：**Deploy from a branch**
   - Branch：**main**，資料夾揀 **/ (root)** → **Save**
4. 等 1–3 分鐘，遊戲網址就係：

   ```
   https://<username>.github.io/night-school/
   ```

   （`<username>` 換做你自己嘅 GitHub 用戶名。）
5. 先直接開上面條 link 試玩，見到登入畫面、模型載入成功即係得。
6. Google Sites：用 `Night-School-GoogleSites-Embed-GitHub.html`，
   先將入面 **兩處** `USERNAME` 換做你嘅 GitHub 用戶名，
   再成段 copy 貼入 Google Sites → **插入 → 嵌入 → 嵌入代碼**。

## 通知橫額點睇（唔使估邊度出事）

- **「模型有 X 個載入唔到…GitHub Pages」**：學校網絡擋咗 GitHub，或者 `assets/models/` 未完整上載。遊戲會用簡化方塊後備，照玩得。
- **「模型載入好慢或者被擋住」**（20 秒未載入完）：多數係學校網絡擋 GitHub Pages。
- **「Three.js 遊戲引擎載入唔到」**：`assets/three.min.js` 未上載，或者 GitHub 被擋。
- **「Firebase 連唔到」**：只影響登入／多人／雲端存檔，單人用本機帳戶照玩。
- Google Sites 嵌入版如果 15 秒都載入唔到，會彈紅色通知話 GitHub Pages 可能被擋，並俾直接 link 你試。

影低通知畫面俾我知，就知邊部分出事。

## 之後更新遊戲

喺 repo 用 **Add file → Upload files** 上載新版 `index.html`（同名會覆蓋）→ Commit，
等 1–2 分鐘 GitHub Pages 自動更新。模型有改先再上載 `assets/`。
