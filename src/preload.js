const { contextBridge, ipcRenderer } = require('electron');
const IN = ['song', 'clock', 'look', 'state'], OUT = ['set', 'offset', 'preview', 'again', 'refetch', 'update', 'install', 'privacy', 'move', 'open', 'ready', 'stats'];
contextBridge.exposeInMainWorld('bridge', { platform: process.platform, on: (c, f) => { if (IN.includes(c)) ipcRenderer.on(c, (_, v) => f(v)); }, call: (c, ...a) => OUT.includes(c) ? ipcRenderer.invoke(c, ...a) : Promise.reject(new Error('unknown call')) });
