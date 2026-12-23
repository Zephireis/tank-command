const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  chatConfig: () => ipcRenderer.invoke('chat-config'),
  messages: () => ipcRenderer.invoke('chat-messages'),
  send: (username, content) => ipcRenderer.invoke('chat-send', { username, content }),
  tankpit: (endpoint) => ipcRenderer.invoke('tankpit-api', endpoint),
  pin: (on) => ipcRenderer.send('toggle-pin', on),
  screenshot: (rect) => ipcRenderer.invoke('take-screenshot', rect)
});
