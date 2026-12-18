# 星光快遞 · Lichu 2027

一款原創像素風生日平台遊戲。收集星光、穿越三個世界，抵達終點即可解鎖生日祝福。星星為選擇性挑戰，失足會在最近的存檔點重試。

[線上試玩](https://luap580101.github.io/lichu_2027_hbd/)

## 本機開發

需要 Node.js 20.19+ 或 22.12+（開發時使用 Node.js 24）。

```sh
npm ci
npm run dev
```

電腦使用方向鍵或 A / D 移動，以空白鍵、上方向鍵或 W 跳躍。手機可同時按方向與跳躍按鈕，支援直向及橫向畫面。

## 修改遊戲

- `src/levels.ts`：關卡地形、間距、移動平台速度、星星和存檔點位置。
- `src/game.ts`：移動速度、重力、跳躍速度與容錯設定。
- `src/assets/chipmunk-courier.png`：角色的站立、跑步及跳躍四格素材。
- `src/art.ts`：角色影格切分、場景及裝飾。
- `src/main.ts`：標題、關卡提示及通關祝福。

## 正式打包

```sh
npm run build
npm run preview
```

`dist/` 是可部署到靜態網站的完整遊戲，資源採相對路徑，可放在 GitHub Pages 專案路徑下。
