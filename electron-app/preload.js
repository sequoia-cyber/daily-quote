const { contextBridge, ipcRenderer } = require('electron');

// 通过主进程代理网络请求，绕开 file:// 页面对外网 fetch 的限制
contextBridge.exposeInMainWorld('__electronNet', {
  fetchText: (url) => ipcRenderer.invoke('net:fetch', url)
});
