const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    openFile: () => ipcRenderer.invoke('dialog:openFile'),
    saveFile: (content, filePath) => ipcRenderer.invoke('save-file', { content, filePath }),
    autoSave: (content, filePath) => ipcRenderer.invoke('auto-save', { content, filePath }),
    exportPDF: (htmlContent) => ipcRenderer.invoke('export-pdf', htmlContent),
    onMenuOpen: (callback) => ipcRenderer.on('menu-open', callback),
    onMenuSave: (callback) => ipcRenderer.on('menu-save', callback),
    onMenuSaveAs: (callback) => ipcRenderer.on('menu-save-as', callback),
    onMenuExportPDF: (callback) => ipcRenderer.on('menu-export-pdf', callback)
});
