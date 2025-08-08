const { contextBridge, ipcRenderer } = require('electron');

// GPT interaction API
contextBridge.exposeInMainWorld('gptBridge', {
  sendMessage: (player, message, opts) => ipcRenderer.invoke('gptBridge:sendMessage', player, message, opts),
  getLog: () => ipcRenderer.invoke('gptBridge:getLog'),
  clearLog: () => ipcRenderer.invoke('gptBridge:clearLog'),
});

// NEW: Session storage API
contextBridge.exposeInMainWorld('sessionBridge', {
  save: (log) => ipcRenderer.invoke('sessionBridge:save', log),
  load: () => ipcRenderer.invoke('sessionBridge:load'),
});

contextBridge.exposeInMainWorld('characterBridge', {
    load: (playerName) => ipcRenderer.invoke('characterBridge:load', playerName),
    save: (playerName, stateObj) => ipcRenderer.invoke('characterBridge:save', playerName, stateObj)
});

contextBridge.exposeInMainWorld('menuBridge', {
  onClearLog: (callback) => ipcRenderer.on('menu:clearLog', callback),
  onFullReset: (callback) => ipcRenderer.on('menu:fullReset', callback),
  onSetTheme: (callback) => ipcRenderer.on('menu:setTheme', (_event, theme) => callback(theme))
});
