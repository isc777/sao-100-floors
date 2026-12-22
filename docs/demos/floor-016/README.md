# 第 16 層試玩版

在倉庫根目錄執行 `python3 -m http.server 8000 -d docs`，開啟 `http://localhost:8000/demos/floor-016/`。加上 `?lang=en` 看英文版。

操作：WASD 移動、Shift 衝刺、左鍵斬擊（按住放劍技）、右鍵彈反、空白鍵閃避、C 跳躍、Tab 鎖定、E 互動、F 回復結晶、G 止血膏、Esc 選單。手機使用共用觸控介面。

`?dev=1` 不寫入存檔，並開放 `window.__f016` 供測試；再加 `&skip=1` 略過登入。

| 檔案 | 內容 |
| :--- | :--- |
| `index.html`、`main.js`、`world.js`、`creatures.js`、`townsfolk.js`、`sculpted.js`、`sound.js`、`data.js`、`vfx.js`、`detail.js`、`style.css`、`sky.json`、`assets/` | 現行版本：濕木雨林與鱷魚王琦利克 |
| `classic.html`、`game.js`、`world-data.js` | 舊版世界（@roblox01011），原 `index.html` 改名 |
| `boss.html` | 換殼隱者決戰（@roblox01011），現為野外菁英 |

## 特效與材質

| 檔案 | 內容 |
| :--- | :--- |
| `vfx.js` | 圖集粒子（全部粒子一次繪製）、筆絲刀光、劍身殘影、貼合地形的地面預警、後製（環境光遮蔽、光暈、折射震波、調色） |
| `detail.js` | 地面細節、隨風的草、深淺與泡沫水面（映出樹牆與天光）、轉移門漩渦 |
| `assets/flow.webp` | 8×8 動畫圖集：塵團 32 格、水花 32 格 |
| `assets/marks.webp` | 2×2 圖集：刀光筆絲、爆閃、飛濺環、雲霧 |
| `assets/``ground*`、`planks`、`bark`、`thatch` | 可拼接材質 |
| `assets/creatures.glb` | 沼澤鱷、鱷魚侍衛、濕地蛙兵、鱷魚王琦利克的雕塑部位，含遠處用的低面數版 |
| `assets/townsfolk.glb` | 塔莉亞、巴魯、奧倫、希婭的雕塑部位，外貌依 `floors/floor-016/npcs/` 角色卡 |
| `assets/sculpt.py`、`assets/bake-*.py` | 產生上列貼圖與模型的程式 |

貼圖與怪物模型全部由 `bake-*.py` 運算產生，沒有外部素材，也不是生圖模型的輸出。手感參考 [miguels-revenge](https://github.com/Zzz12121/miguels-revenge) 的分層命中與頓幀做法，未使用該專案的檔案或程式碼。

畫質「自動」在桌機用中、手機用低；桌機連續約 5 秒低於 30 幀會降為低。低畫質關閉後製並減少草與粒子。「減少動態」會關閉鏡頭震動與折射震波，並減弱閃光。

### 怪物模型

部位以距離場雕塑後取等值面、減面，顏色、粗糙度與環境遮蔽存在頂點色。動作由 `creatures.js` 的姿勢函式計算，軀幹沿 31 節脊椎在 GPU 上彎曲，擺尾與翻滾共用同一套變形。18 公尺外，或低畫質時 8 公尺外，換成低面數版本。

重新產生：`python3 assets/bake-creatures.py assets`（需要 numpy、scipy、scikit-image、fast-simplification）。

### 鎮民模型

身體、頭與手臂由 `assets/bake-townsfolk.py` 雕塑，五官畫在畫布貼圖上並沿臉部曲面貼合，會眨眼、說話與轉頭。每人有自己的習慣動作：塔莉亞看水位、巴魯抹手、奧倫掂水囊、希婭閉眼聽震動。重新產生：`python3 assets/bake-townsfolk.py assets`。

## 戰鬥

主角：左鍵四段連斬；疾跑中是突刺，跳起後是下劈，彈反成功後 1.1 秒內是居合反擊；按住放開是劍技。鎖定時側移會面向敵人，閃避也依方向側閃。

小怪數值在 `data.js` 的 `MOVES`。預警全部 0.8 秒以上，地面標示就是判定範圍。

| 敵人 | 招式 |
| :--- | :--- |
| 沼澤鱷 | 撕咬（流血，咬中後可能接死亡翻滾）、甩尾（攻擊側後方，可跳過，不可彈反）、躍咬 |
| 濕地蛙兵 | 跳刺、高跳插擊（不可彈反）、彈舌（把人拉近） |
| 鱷魚侍衛 | 劈戟、橫掃、盾擊（擊暈）；待機時舉盾，正面傷害減為六成，劍技可破防 |

守層 Boss 的招式與數值照 `floors/floor-016/boss.md`，只加強動作：轉頭盯人、蓄力顫抖、吼叫、受擊、踏水與躍出水面的俯仰。

### 換成 GPT 生成的遮罩

用下列提示詞生成一張正方形圖，再執行 `python3 assets/bake-vfx.py assets 你的圖.png`，會取代 `marks.webp` 的四個形狀。

> One square 2x2 grayscale VFX density-mask atlas, four equal precisely aligned quadrants, no borders, no text. Pure black background, white = full density, smooth density gradients, fine capillary detail. Top-left: horizontal brushed sword-slash filaments running left to right, brighter toward the lower part, touching both side edges. Top-right: sharp radial impact burst with uneven thin rays, centered. Bottom-left: top-down ring of splashing water with ragged droplets, hollow center. Bottom-right: soft wispy mist cloud fading out before the quadrant edge. Black, grey and white only.

尚未實作：四個支線、店家買賣、室內。難度尚未經真人試玩調整。

AI 協作：場景、角色、程式與合成音效由 AI 協助製作，`human_reviewed: false`。設定見 [`floors/floor-016/`](../../../floors/floor-016/README.md)。
