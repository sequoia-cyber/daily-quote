const {app, BrowserWindow, Menu, ipcMain} = require('electron');
const path = require('path');
const https = require('https');
const http = require('http');

// 单实例锁：防止重复启动多个窗口
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  let win;

  function createWindow() {
    win = new BrowserWindow({
      width: 1440,
      height: 900,
      minWidth: 360,
      minHeight: 640,
      backgroundColor: '#1c1411',
      title: '每日一言 · 撕历见言',
      show: false,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, 'preload.js')
      }
    });

    Menu.setApplicationMenu(null);

    // 窗口就绪后再显示，避免白屏闪烁
    win.once('ready-to-show', () => {
      win.show();
    });

    win.loadFile(path.join(__dirname, 'app', 'index.html'));

    // 权限：允许地理定位（用于真实定位）
    win.webContents.session.setPermissionRequestHandler((wc, permission, cb) => {
      cb(permission === 'geolocation');
    });

    win.on('closed', () => {
      win = null;
    });
  }

  app.on('second-instance', () => {
    // 用户再次点击 exe 时，聚焦已有窗口
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });

  // 网络代理：主进程用 Node 请求，绕开 file:// 页面对外网 fetch 的限制
  ipcMain.handle('net:fetch', (event, url) => {
    return new Promise((resolve, reject) => {
      const lib = url.startsWith('https') ? https : http;
      const req = lib.get(url, {timeout: 8000, headers: {'User-Agent': 'Mozilla/5.0 DailyQuote'}}, (res) => {
        let data = '';
        res.on('data', (chunk) => { data += chunk; });
        res.on('end', () => { resolve(data); });
      });
      req.on('timeout', () => { req.destroy(); reject(new Error('timeout')); });
      req.on('error', (e) => { reject(e); });
    });
  });

  app.whenReady().then(() => {
    createWindow();
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
