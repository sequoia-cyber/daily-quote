# 每日一言 · 撕历见言

> 撕开一日，得一句话。

一个 Awwwards 级质感的「日历 + 黄历 + 名言」仪式感应用。每一天都像撕下一页日历——公历农历、干支生肖、宜忌冲煞、节气星座与实时天气，化成一纸有出处的中外名言。

## ✨ 特性

- **撕历见言签名交互**：按住「撕」向下拖动，翻卷的纸页后浮现当日名言
- **完整黄历**：公历/农历、干支、生肖、宜忌、冲煞、节气、星座（基于 lunar-javascript）
- **九套主题**：liquid glass、macOS、modern、minimal、vivid、中式宫廷、清新蓝绿、赛博朋克、Minecraft 像素风
- **实时天气**：温度/体感/湿度/地表温度/海拔/风速风向/AQI，逐小时预报 + 未来七日趋势图
- **三语切换**：中 / 英 / 日，名言随之切换
- **世界地图选点**：苹果地图式实时昼夜着色，滚轮缩放、拖动平移，点击任意地点切换天气
- **城市水墨背景**：按地点匹配手绘水墨风背景图
- **明暗自动 / 手动**：背景随时间与昼夜相位变化
- **历史上的今天**：任意日期的大事记、出生、逝世，客观来源（Wikipedia，CC BY-SA 4.0），中英日三语
- **世界节日**：任意日期全球各国法定节日（覆盖 100+ 国家/地区，含国旗），客观来源（Nager.Date 公共数据库）

## 🚀 运行

### 网页版（最快）

直接用浏览器打开 `app/index.html` 即可，零依赖、无需构建。

### 桌面版（独立 exe）

```bash
npm install -D electron@33.2.0 electron-packager
npx electron-packager electron-app "每日一言" \
  --platform=win32 --arch=x64 \
  --electron-version=33.2.0 --out=dist \
  --icon=assets/icon.ico
```

产物在 `dist/每日一言-win32-x64/每日一言.exe`。

## 🗂 结构

```
app/            应用源码（HTML/CSS/JS，纯前端）
  scenes/       城市水墨背景图（WebP）
  vendor/       lunar-javascript 黄历库
  fonts/        像素字体
electron-app/   Electron 打包配置（main.js / preload.js）
assets/         图标源文件（icon.svg / icon.ico）
```

## 📡 数据来源

- 天气：Open-Meteo（实时优先，离线时用内置快照兜底）
- 定位：设备 GPS → IP 定位 → 默认城市（桂林）三级降级
- 黄历：lunar-javascript（本地计算，覆盖 1900–2100）
- 历史上的今天：Wikipedia「On this day」（CC BY-SA 4.0）
- 世界节日：Nager.Date 公共假日数据库（覆盖全球 100+ 国家/地区）

## 📄 许可

代码 MIT；lunar-javascript 版权见 `app/vendor/LICENSE-lunar-javascript.txt`。
