# 夜校 Night School v7

3D 第一身多人恐怖逃生遊戲（Piggy 式）：最多 12 人，隨機 1–2 人做長臂校長 Boss（要揮爪打中先捉到，掂到唔算）；單人模式有 AI 校長同 AI 隊友；14 間房、彩色鎖匙、多步逃生任務鏈；有解鎖（皮膚／電筒色）同存檔。

**v7 取代 v6 單檔版**（`Night-School-v6.html`，約 8.3MB）。v7 係將 v6 原樣拆成多檔案專案：玩法、畫質、模型、Firebase 設定全部保留，冇壓縮、冇刪貼圖／法線、冇換校長模型。唯一行為改動：模型載入失敗時，主選單狀態列會**列出邊啲模型載入唔到**（唔再淨係數量），後備方塊照舊，照樣玩得。

## 本機點行

唔好直接用 `file://` 開 `index.html`——瀏覽器會擋 GLB 模型嘅 fetch，模型會全部載入唔到。要起一個本機 HTTP server：

```bash
cd night-school-v7
python3 -m http.server 8000
# 然後開 http://localhost:8000/
```

（任何靜態 server 都得，例如 `npx serve .`。）

## 檔案結構

```
index.html                  主頁（登入閘、主選單、HUD、商店、大堂等畫面）
css/style.css               全部樣式（登入背景引用 assets/textures/login-bg.jpg）
js/
  auth-gate.js              登入閘門先行檢查（未登入入唔到主頁）
  vendor/three.bundle.js    Three.js r186 + GLTFLoader（MIT，見檔尾 license）
  firebase-config.js        Firebase 設定（沿用 v6，唔好亂改）
  save-auth.js              存檔／解鎖 + 帳戶系統（本機帳戶後備）
  audio.js                  音效（Web Audio 合成，冇音檔）
  scene.js                  Three.js 場景、燈光、畫質
  models.js                 MODEL_FILES 路徑表 + loadModels 載入／失敗名單
  map.js                    模型磚塊（牆／地板／圍欄）+ 互動房門
  items.js                  任務物品定義（彩色匙／工具／密碼紙）
  build-school.js           buildSchool() 地圖建造（14 房、走廊、操場、校門）
  characters.js             角色模型 makeAvatar
  game-state.js             遊戲狀態 G + A* 尋路
  player.js                 控制（鍵盤／搖桿／多點觸控）
  quests.js                 Piggy 任務鏈
  boss-attack.js            校長揮爪攻擊
  viewmodel.js              第一身手臂（電筒手／校長利爪）
  hud.js                    HUD／訊息
  solo.js                   開局／結束、AI 隊友、jumpscare
  boss.js                   恐怖機關 + AI 校長
  main-loop.js              主循環 + FPS 自動畫質調節
  shop.js                   商店 UI
  multiplayer.js            Firebase Auth／雲端存檔／多人房間
  ui.js                     模型預覽圖、教學、故事開場
  main.js                   主選單接線 init()
assets/
  models/*.glb              62 個 3D 模型（由 v6 base64 逐 byte 解碼，冇重新壓縮）
  textures/login-bg.jpg     登入背景圖（原圖，冇壓縮）
  audio/                    空（音效係 Web Audio 合成）
.nojekyll                   GitHub Pages 用，唔好刪
```

JS 係 classic scripts（唔係 ES modules），靠載入順序同 global 共享，順序同 v6 一致——唔好調亂 `index.html` 入面嘅 script 次序。

## 部署去 GitHub Pages

1. 將呢個資料夾內容推上 GitHub repo（`index.html` 要喺 repo 根目錄，或者用 `/docs` 資料夾，喺 Settings → Pages 揀返對應 branch 同資料夾）。
2. Settings → Pages → Build and deployment → Source 揀「Deploy from a branch」，揀 branch（例如 `main`）同 `/ (root)`，Save。
3. 等一兩分鐘，Pages 會俾一條 `https://realyoking.github.io/Night-school/` 網址。
4. 之後每次 push，Pages 會自動更新；如果見到舊版，係瀏覽器 cache，強制重新整理（Ctrl/Cmd+Shift+R）。

## 貼入 Google Sites（學校用）

喺 Google Sites 插入 → 嵌入 → 嵌入代碼，貼呢段（將網址換成你嘅 GitHub Pages 網址）：

```html
<iframe src="https://realyoking.github.io/Night-school/" width="100%" height="720" style="border:0" allow="fullscreen" allowfullscreen></iframe>
```

注意：Google Sites 嵌入只係將 GitHub Pages 頁面框入嚟，**唔會繞過學校封鎖**。如果學校封咗 GitHub，iframe 入面一樣開唔到：

| 畫面見到咩 | 多數係邊度封 |
|---|---|
| iframe 成片空白／白色，冇任何遊戲畫面 | `github.io` 俾學校網絡／管理員封咗（Chrome 會顯示 `ERR_BLOCKED_BY_ADMIN` 或連線逾時；喺 iframe 入面可能只係白畫面） |
| 登入畫面出到，但背景圖唔見／模型變方塊，主選單狀態列列出載入唔到嘅模型名 | 主頁開到，但 `assets/` 檔案俾封或者載入失敗——睇狀態列名單就知邊啲檔案出事，遊戲照玩得（後備方塊） |
| 入到主頁但「連線狀態」話連唔到 Firebase | Firebase（`gstatic.com`／`firebasedatabase.app`）俾封——會自動用本機帳戶後備，單人照玩，多人／雲端存檔用唔到 |
| 字型唔同咗（唔係 Noto） | Google Fonts 俾封，唔影響玩 |
| 成個 Google Sites 都開唔到 | 學校連 Google Sites 都封，呢條路行唔通，要用本機 server 或者其他學校開到嘅主機 |

想確認係咪學校封：用同一部機連手機熱點開同一條網址，熱點開到、學校 Wi-Fi 開唔到，就係學校網絡封。

## Firebase 設定（沿用 v6）

設定喺 `js/firebase-config.js`，項目 `night-school-d2a79`，**唔好自己作新 config，唔好將任何密碼／token 寫入 repo**。要用齊登入／雲端存檔／多人，Firebase Console 要開：

- **Authentication → Sign-in method → Email/Password**：啟用（遊戲將用戶名映射做 `用戶名@night-school.app`；冇 Google 登入、冇遊客模式，呢個係設計，唔好加）。
- **Realtime Database**：已用 asia-southeast1 實例。遊戲用嘅路徑：`users/$uid`（雲端存檔）、`rooms/$code`（多人房間），同 `.info/connected` 偵測連線。**冇用 Firestore，唔使開。**
- **Authentication → Settings → Authorized domains**：要加你部署嘅網域（例如 `realyoking.github.io`），唔加嘅話登入會俾 Firebase 拒絕。
- **Realtime Database 規則**：要自己喺 Console 確認而家嘅規則係點（呢份 README 唔聲稱而家規則內容）；規則應該只俾登入用戶讀寫自己嘅 `users/$uid` 同房間 `rooms/$code`，唔好開全公開寫入。
- SDK 係執行時由 `www.gstatic.com` 載入 compat 版 10.12.2（app／auth／database）。連唔到 Firebase 時自動用本機帳戶後備（localStorage，密碼存 SHA-256 hash），唔會白畫面；但多人同雲端存檔要連到先用得。

## 模型出處／授權

62 個 GLB 全部由 v6 內嵌 base64 原樣抽出，冇重新壓縮、冇刪貼圖／法線。最大係校長 `principal.glb`（約 1.0MB，rigged，idle／walk／run／attack 動作，冇 kill 動作，捉人用 attack + jumpscare）。

| 檔案 | 出處 | 授權 |
|---|---|---|
| `principal` | Ali 提供嘅 rigged 長臂校長模型 | 由 Ali 確認 |
| `street-light` | v6 註解寫「Ali 俾嘅 street_light_lamp 模型」 | 授權未確認 |
| `skeleton` | Sketchfab「Skeleton」by diegoluga | 授權未確認（v6 未寫明） |
| `desk` | Sketchfab「School Desk」by barism09 | CC BY |
| `desk2` | Sketchfab「Chinese High School Desk Chair」by renderedbyzhai | 授權未確認（v6 未寫明） |
| `wheelchair` | Sketchfab「Wheel Chair」by Mohamed_Zain | 授權未確認（v6 未寫明） |
| `piano` | Sketchfab「Saloon Piano」by addddy | CC BY-NC（**非商業**，留意） |
| `cctv` | Sketchfab「CCTV Camera」by Smoggybeard | 授權未確認（v6 未寫明） |
| `medkit` | Sketchfab「Medkit」by bumstrum | 授權未確認（v6 未寫明） |
| `crowbar` | Sketchfab「Crowbar」by SuperiorOne | 授權未確認（v6 未寫明） |
| `recorder` | Sketchfab「H4n Pro Audio Recorder」by Lillya | 授權未確認（v6 未寫明） |
| `walkie` | Sketchfab「1980s Walky Talky」by sketchgod | 授權未確認（v6 未寫明） |
| 其餘 50 個（見下） | v6 註解歸入 Kenney（kenney.nl）模型包：Mini Characters／Graveyard／Furniture／Platformer／Building／Nature／City Roads | Kenney 包本身係 CC0，但 v6 未逐個檔案註明屬於邊個包，**逐個授權未確認** |

其餘 50 個：`char-student`、`char-jiawu`、`char-clown`、`char-robot`、`char-king`、`ghost`、`chair`、`bookcase`、`locker`、`books`、`computer`、`keyboard`、`laptop`、`table`、`plant`、`trashcan`、`box`、`lamp-ceiling`、`key`、`door`、`lantern`、`coffin`、`candle`、`pumpkin`、`wall`、`wall-window`、`wall-doorway`、`floor-tile`、`ceiling-tile`、`column`、`door-panel`、`plating`、`iron-fence`、`gate`、`lightpost`、`brick-wall`、`bench-out`、`lantern-glass`、`tree-oak`、`tree-pine`、`path-tile`、`grass-tile`、`bush`、`signpost`、`path-stone`、`road-tile`、`rug`、`ceiling-fan`、`coat-rack`、`bench`

Three.js r186（MIT license 喺 `js/vendor/three.bundle.js` 檔尾）。字型用 Google Fonts Noto Sans TC／Noto Serif TC（執行時載入）。

公開部署前，建議將「授權未確認」嗰啲逐個去 Sketchfab 原頁確認授權同署名要求，尤其 `piano` 係 CC BY-NC。

## v6 → v7 改咗咩

- 單檔 HTML（約 8.3MB）拆成上面嘅多檔案結構；62 個模型、登入背景圖、Three.js bundle 全部抽做獨立檔案，逐 byte 相同，冇壓縮降質。
- `MODEL_FILES` 嘅值由 base64 data URI 改做相對路徑 `assets/models/<key>.glb`，載入邏輯（分批延遲載入、後備方塊）不變。
- 唯一行為改動：模型載入失敗時狀態列列出失敗模型名單。
- 登入閘、冇 Google 登入、冇遊客後門、登入畫面冇紅色 X、Firebase 設定、玩法、美術風格全部同 v6 一致，冇改。

## 已知限制／未實測

- 拆檔後做過嘅係邏輯同靜態驗證（JS 語法、檔案齊全、HTTP 200、id／按鈕／function 名單同 v6 對照、載入失敗名單邏輯、登入閘邏輯），**唔等於真人試玩**。
- 真・多人連線（真 Firebase 房間、12 人）、手機多點觸控手感、jumpscare 實際效果、贏／輸完整流程，拆檔後**未實測**，要真機玩一次先算。
- 外部依賴：Google Fonts、Firebase SDK（gstatic）同 Firebase 服務本身；學校網絡封咗會降級（見上表），唔會白畫面，但多人／雲端存檔會用唔到。
- 如果成個 `js/` 資料夾俾封，頁面會冇反應（得 HTML 畫面）——呢個情況要換主機，唔係改 code 解決到。
