const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    openFile: () => ipcRenderer.invoke('dialog:openFile'),
    saveFile: (content, filePath) => ipcRenderer.invoke('save-file', { content, filePath }),
    autoSave: (content, filePath) => ipcRenderer.invoke('auto-save', { content, filePath }),
    onMenuOpen: (callback) => ipcRenderer.on('menu-open', callback),
    onMenuSave: (callback) => ipcRenderer.on('menu-save', callback),
    onMenuSaveAs: (callback) => ipcRenderer.on('menu-save-as', callback),
    exportPDF: (htmlContent) => ipcRenderer.invoke('export-pdf', htmlContent),
    exportEPUB: (htmlContent, title) => ipcRenderer.invoke('export-epub', { htmlContent, title }),
    onMenuExportPDF: (callback) => ipcRenderer.on('menu-export-pdf', callback),
    onMenuExportEPUB: (callback) => ipcRenderer.on('menu-export-epub', callback)
});
