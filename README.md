# 每日飲食紀錄 Nutrition Tracker

這是一個 React + Vite 單頁網頁，可用來每天紀錄飲食、計算卡路里與三大營養素。

## 本機測試

請先安裝 Node.js。

```bash
npm install
npm run dev
```

## 部署到 Vercel

1. 到 Vercel 註冊或登入
2. 建立 New Project
3. 上傳這個專案，或先放到 GitHub 再匯入
4. Framework 選 Vite
5. Build Command：`npm run build`
6. Output Directory：`dist`
7. 按 Deploy

## 注意事項

目前資料儲存在瀏覽器 localStorage：同一台手機會保留，換裝置不會同步，清除瀏覽器資料會刪除紀錄。
