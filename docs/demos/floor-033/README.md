# 第 33 層試玩版

在倉庫根目錄執行 `python3 -m http.server 8000 -d docs`，開啟 `http://localhost:8000/demos/floor-033/`。加上 `?lang=en` 看英文版。

操作：WASD 移動、Shift 衝刺、左鍵斬擊（按住放劍技）、右鍵彈反、空白鍵閃避、C 跳躍、Tab 鎖定、E 互動、F 回復結晶、G 解毒劑、Esc 選單。手機使用共用觸控介面。

連段最後一擊較重；衝刺中攻擊是突進斬，跳起時攻擊是下劈，彈反後立刻攻擊是反擊。鎖定時側走與後退會面向敵人。動作中先按下一個指令，會在動作結束後接著執行。

`?dev=1` 不寫入存檔，並開放 `window.__f033` 供測試；再加 `&skip=1` 略過登入。

## 特效與材質

| 檔案 | 內容 |
| :--- | :--- |
| `vfx.js` | 圖集粒子（全部粒子一次繪製）、筆絲刀光、地面預警、後製（光暈、環境遮蔽、折射震波、調色） |
| `detail.js` | 地面細節、隨風的草、轉移門漩渦、砂岩層理、牆面積沙、布料擺動 |
| `props.js` | 台地、風蝕岩、仙人掌、獸骨、車輪、沙堆與沉鐘的造型 |
| `townsfolk.js` | 瑪倫、伊萊、布蘭特的表情與待機動作 |
| `assets/flow.webp` | 8×8 動畫圖集：塵團 32 格、水花 32 格 |
| `assets/marks.webp` | 2×2 圖集：刀光筆絲、爆閃、飛濺環、雲霧 |
| `assets/ground*`、`planks`、`rust` | 可拼接材質 |
| `assets/townsfolk.glb` | 三位居民的模型，含遠處用的低面數版 |
| `assets/creatures.glb` | 巨蜂、巨蜈、鏽尾毒蠍的雕塑部位，含遠處用的低面數版 |
| `assets/sculpt.py`、`assets/bake-*.py` | 產生上列貼圖與模型的程式 |

貼圖與怪物模型全部由 `bake-*.py` 運算產生，沒有外部素材，也不是生圖模型的輸出。手感參考 [miguels-revenge](https://github.com/Zzz12121/miguels-revenge) 的分層命中與頓幀做法，未使用該專案的檔案或程式碼。

畫質「自動」在桌機用中、手機用低；桌機連續約 5 秒低於 30 幀會降為低。低畫質關閉後製並減少草與粒子。「減少動態」會關閉鏡頭震動與折射震波，並減弱閃光。

### 怪物模型

部位以距離場雕塑後取等值面、減面，顏色、粗糙度與環境遮蔽存在頂點色。動作由 `creatures.js` 的姿勢函式計算，毒囊半透明，包在骨籠裡；沙子積在關節與甲縫。18 公尺外，或低畫質時 8 公尺外，換成低面數版本。

重新產生：`python3 assets/bake-creatures.py assets`（需要 numpy、scipy、scikit-image、fast-simplification）。

居民：`python3 assets/bake-townsfolk.py assets`（同樣的套件）。

### 小怪招式

傷害與範圍寫在 `data.js`。預警期間地面有範圍標記，站出標記就不會被打中。

| 怪物 | 招式 | 預警（秒） | 應對 |
| :--- | :--- | ---: | :--- |
| 鏽翅巨蜂 | 俯衝 | 0.85 | 側閃或彈反 |
| 鏽翅巨蜂 | 尾針（中毒） | 0.8 | 後退或彈反 |
| 鏽翅巨蜂 | 振翅沙風（擊退） | 0.9 | 離開範圍，不可彈反 |
| 沙棘巨蜈 | 噬咬（中毒） | 0.95 | 側閃或彈反；立起時腹部外露，受到的傷害為 1.5 倍 |
| 沙棘巨蜈 | 竄襲 | 1.0 | 側閃，不可彈反 |
| 沙棘巨蜈 | 盤身橫掃 | 1.0 | 跳過或離開範圍，不可彈反 |

頭目的招式、時間與傷害依 `floors/floor-033/boss.md`。

### 換成 GPT 生成的遮罩

用下列提示詞生成一張正方形圖，再執行 `python3 assets/bake-vfx.py assets 你的圖.png`，會取代 `marks.webp` 的四個形狀。

> One square 2x2 grayscale VFX density-mask atlas, four equal precisely aligned quadrants, no borders, no text. Pure black background, white = full density, smooth density gradients, fine capillary detail. Top-left: horizontal brushed sword-slash filaments running left to right, brighter toward the lower part, touching both side edges. Top-right: sharp radial impact burst with uneven thin rays, centered. Bottom-left: top-down ring of splashing sand with ragged droplets, hollow center. Bottom-right: soft wispy mist cloud fading out before the quadrant edge. Black, grey and white only.

尚未實作：店家買賣、室內、《沉岩》採礦考驗。難度尚未經真人試玩調整。

AI 協作：場景、角色、程式與合成音效由 AI 協助製作，`human_reviewed: false`。設定見 [`floors/floor-033/`](../../../floors/floor-033/README.md)。
