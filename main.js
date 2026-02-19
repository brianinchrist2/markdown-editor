const { app, BrowserWindow, ipcMain, dialog, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');

function createMenu(win) {
    const isMac = process.platform === 'darwin';

    const template = [
        {
            label: 'File',
            submenu: [
                {
                    label: 'Open File',
                    accelerator: 'CmdOrCtrl+O',
                    click: () => {
                        win.webContents.send('menu-open');
                    }
                },
                {
                    label: 'Save',
                    accelerator: 'CmdOrCtrl+S',
                    click: () => {
                        win.webContents.send('menu-save');
                    }
                },
                {
                    label: 'Save As',
                    accelerator: 'CmdOrCtrl+Shift+S',
                    click: () => {
                        win.webContents.send('menu-save-as');
                    }
                },
                {
                    label: 'Export to PDF',
                    accelerator: 'CmdOrCtrl+Shift+P',
                    click: () => {
                        win.webContents.send('menu-export-pdf');
                    }
                },
                { type: 'separator' },
                { role: 'quit' }
            ]
        },
        {
            label: 'Edit',
            submenu: [
                { role: 'undo' },
                { role: 'redo' },
                { type: 'separator' },
                { role: 'cut' },
                { role: 'copy' },
                { role: 'paste' }
            ]
        },
        {
            label: 'View',
            submenu: [
                { role: 'reload' },
                { role: 'forceReload' },
                { role: 'toggleDevTools' },
                { type: 'separator' },
                { role: 'resetZoom' },
                { role: 'zoomIn' },
                { role: 'zoomOut' },
                { type: 'separator' },
                { role: 'togglefullscreen' }
            ]
        }
    ];

    const menu = Menu.buildFromTemplate(template);
    Menu.setApplicationMenu(menu);
}

function createWindow() {
    const win = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            preload: path.join(__dirname, 'preload.js'),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    win.loadFile('index.html');
    createMenu(win);
    // win.webContents.openDevTools(); // Optional: Keep commented out for production, uncomment for debug
}

app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// Handle file open request
ipcMain.handle('dialog:openFile', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
        properties: ['openFile'],
        filters: [{ name: 'Markdown', extensions: ['md', 'markdown'] }]
    });

    if (canceled) {
        return { canceled: true };
    } else {
        const filePath = filePaths[0];
        const content = fs.readFileSync(filePath, 'utf-8');
        return { canceled: false, filePath, content };
    }
});

// Handle file save request
ipcMain.handle('save-file', async (event, { filePath, content }) => {
    if (!filePath) {
        const { canceled, filePath: savePath } = await dialog.showSaveDialog({
            filters: [{ name: 'Markdown', extensions: ['md', 'markdown'] }]
        });
        if (canceled) {
            return { canceled: true };
        }
        filePath = savePath;
    }

    try {
        fs.writeFileSync(filePath, content);
        return { canceled: false, filePath };
    } catch (error) {
        console.error('Failed to save file:', error);
        return { canceled: true, error: error.message };
    }
});

// Handle auto-save request (silent save, no dialog)
ipcMain.handle('auto-save', async (event, { filePath, content }) => {
    if (!filePath) {
        return { success: false, error: 'No file path' };
    }

    try {
        fs.writeFileSync(filePath, content);
        return { success: true };
    } catch (error) {
        console.error('Failed to auto-save:', error);
        return { success: false, error: error.message };
    }
});

// Handle PDF export request
ipcMain.handle('export-pdf', async (event, htmlContent) => {
    const { canceled, filePath } = await dialog.showSaveDialog({
        filters: [{ name: 'PDF', extensions: ['pdf'] }],
        defaultPath: 'document.pdf'
    });

    if (canceled || !filePath) {
        return { canceled: true };
    }

    try {
        const win = BrowserWindow.getFocusedWindow();
        const data = await win.webContents.printToPDF({
            printBackground: true,
            pageSize: 'A4'
        });
        fs.writeFileSync(filePath, data);
        return { success: true, filePath };
    } catch (error) {
        console.error('Failed to export PDF:', error);
        return { success: false, error: error.message };
    }
});
