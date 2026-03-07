const { app, BrowserWindow, ipcMain, dialog, Menu, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const nodepub = require('nodepub');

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
                { type: 'separator' },
                {
                    label: 'Export to PDF',
                    click: () => {
                        win.webContents.send('menu-export-pdf');
                    }
                },
                {
                    label: 'Export to EPUB',
                    click: () => {
                        win.webContents.send('menu-export-epub');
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

// Ensure default cover exists for EPUB
const userDataPath = app.getPath('userData');
const defaultCoverPath = path.join(userDataPath, 'default_cover.png');
if (!fs.existsSync(defaultCoverPath)) {
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64');
    fs.writeFileSync(defaultCoverPath, png);
}

// Handle PDF Export
ipcMain.handle('export-pdf', async (event, htmlContent) => {
    const { canceled, filePath } = await dialog.showSaveDialog({
        title: 'Export to PDF',
        defaultPath: 'document.pdf',
        filters: [{ name: 'PDF', extensions: ['pdf'] }]
    });

    if (canceled) return { canceled: true };

    const win = new BrowserWindow({ show: false });
    
    const html = `
    <!DOCTYPE html>
    <html>
    <head>
        <style>
            body { font-family: sans-serif; line-height: 1.6; padding: 40px; }
            img { max-width: 100%; }
            code { background: #f4f4f4; padding: 2px 4px; border-radius: 4px; }
            pre { background: #f4f4f4; padding: 10px; border-radius: 4px; overflow-x: auto; white-space: pre-wrap; }
            blockquote { border-left: 4px solid #ccc; margin: 0; padding-left: 10px; color: #666; }
            table { border-collapse: collapse; width: 100%; margin-bottom: 1em; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
            a { color: #0366d6; text-decoration: none; }
        </style>
    </head>
    <body>
        ${htmlContent}
    </body>
    </html>`;

    try {
        await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
        const data = await win.webContents.printToPDF({
            printBackground: true,
            pageSize: 'A4'
        });
        fs.writeFileSync(filePath, data);
        win.close();
        return { canceled: false, filePath };
    } catch (error) {
        console.error('Failed to export PDF:', error);
        if (!win.isDestroyed()) win.close();
        return { canceled: true, error: error.message };
    }
});

// Handle EPUB Export
ipcMain.handle('export-epub', async (event, { htmlContent, title }) => {
    const { canceled, filePath } = await dialog.showSaveDialog({
        title: 'Export to EPUB',
        defaultPath: 'document.epub',
        filters: [{ name: 'EPUB', extensions: ['epub'] }]
    });

    if (canceled) return { canceled: true };

    try {
        const metadata = {
            id: Date.now().toString(),
            title: title || 'Untitled',
            author: 'Markdown Editor User',
            cover: defaultCoverPath
        };

        const epub = nodepub.document(metadata);
        epub.addSection('Content', htmlContent);

        const fileDir = path.dirname(filePath);
        const fileName = path.basename(filePath, '.epub'); // nodepub adds extension automatically? usually not, but wait.

        // nodepub usage: writeEPUB(folder, filename)
        // If filename is 'mybook', it creates 'mybook.epub'.
        // So we should pass the basename without extension.
        
        await epub.writeEPUB(fileDir, fileName);
        
        return { canceled: false, filePath };
    } catch (error) {
        console.error('Failed to export EPUB:', error);
        return { canceled: true, error: error.message };
    }
});

