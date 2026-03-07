const editor = document.getElementById('editor');
const preview = document.getElementById('preview');
const fileNameDisplay = document.getElementById('file-name');
const container = document.querySelector('.container');
const resizer = document.getElementById('resizer');
const btnSplit = document.getElementById('btn-split');
const btnEditor = document.getElementById('btn-editor');
const btnPreview = document.getElementById('btn-preview');
const btnExport = document.getElementById('btn-export');
const exportPopup = document.getElementById('export-popup');
const optPdf = document.getElementById('opt-pdf');
const optEpub = document.getElementById('opt-epub');
const snippetPopup = document.getElementById('snippet-popup');


// Markdown snippets data
const markdownSnippets = [
    { label: '# ', desc: 'Heading 1' },
    { label: '## ', desc: 'Heading 2' },
    { label: '### ', desc: 'Heading 3' },
    { label: '**text**', desc: 'Bold' },
    { label: '*text*', desc: 'Italic' },
    { label: '~~text~~', desc: 'Strikethrough' },
    { label: '`code`', desc: 'Inline code' },
    { label: '```\ncode\n```', desc: 'Code block' },
    { label: '> ', desc: 'Quote' },
    { label: '- ', desc: 'Bullet list' },
    { label: '1. ', desc: 'Numbered list' },
    { label: '[]()', desc: 'Link' },
    { label: '![alt]()', desc: 'Image' },
    { label: '---', desc: 'Horizontal rule' },
    { label: '| Column 1 | Column 2 |\n|----------|----------|\n| Cell 1   | Cell 2   |', desc: 'Table' },
    { label: '- [ ] ', desc: 'Task list unchecked' },
    { label: '- [x] ', desc: 'Task list checked' }
];

let snippetSelectedIndex = -1;

// Debounce utility
const debounce = (func, wait) => {
    let timeout;
    return (...args) => {
        clearTimeout(timeout);
        timeout = setTimeout(() => func.apply(this, args), wait);
    };
};

// Auto-save function
const autoSave = debounce(async () => {
    if (currentFilePath) {
        await window.electronAPI.autoSave(editor.value, currentFilePath);
        console.log('Auto-saved');
    }
}, 2000);

// --- Snippet Popup Logic ---
const showSnippetPopup = (cursorPos) => {
    snippetPopup.innerHTML = '';
    snippetSelectedIndex = -1;
    
    markdownSnippets.forEach((snippet, index) => {
        const item = document.createElement('div');
        item.className = 'snippet-item';
        item.innerHTML = `<span class="label">${snippet.label}</span><span class="desc">${snippet.desc}</span>`;
        item.addEventListener('click', () => insertSnippet(index));
        snippetPopup.appendChild(item);
    });
    
    // Position popup near cursor
    const editorRect = editor.getBoundingClientRect();
    snippetPopup.style.left = `${cursorPos.left}px`;
    snippetPopup.style.top = `${cursorPos.top + 20}px`;
    snippetPopup.classList.add('show');
};

const hideSnippetPopup = () => {
    snippetPopup.classList.remove('show');
    snippetSelectedIndex = -1;
};

const insertSnippet = (index) => {
    const snippet = markdownSnippets[index];
    const cursorPos = editor.selectionStart;
    const textBefore = editor.value.substring(0, cursorPos);
    const textAfter = editor.value.substring(cursorPos);
    
    // Find the position of the last '/'
    const lastSlashIndex = textBefore.lastIndexOf('/');
    if (lastSlashIndex !== -1) {
        const newText = textBefore.substring(0, lastSlashIndex) + snippet.label + textAfter;
        editor.value = newText;
        
        // Set cursor position after the inserted snippet
        const newCursorPos = lastSlashIndex + snippet.label.length;
        editor.setSelectionRange(newCursorPos, newCursorPos);
    }
    
    hideSnippetPopup();
    editor.focus();
};

const handleSnippetNavigation = (key) => {
    const items = snippetPopup.querySelectorAll('.snippet-item');
    if (items.length === 0) return;
    
    if (key === 'ArrowDown') {
        snippetSelectedIndex = (snippetSelectedIndex + 1) % items.length;
    } else if (key === 'ArrowUp') {
        snippetSelectedIndex = (snippetSelectedIndex - 1 + items.length) % items.length;
    } else if (key === 'Enter' && snippetSelectedIndex >= 0) {
        insertSnippet(snippetSelectedIndex);
        return true;
    } else if (key === 'Escape') {
        hideSnippetPopup();
        return true;
    }
    
    items.forEach((item, i) => {
        item.classList.toggle('selected', i === snippetSelectedIndex);
    });
    
    return true;
};

// Get cursor screen position
const getCursorPosition = () => {
    const cursorPos = editor.selectionStart;
    const textBefore = editor.value.substring(0, cursorPos);
    const lines = textBefore.split('\n');
    const currentLine = lines.length - 1;
    const currentLineLength = lines[currentLine].length;
    
    // Approximate position (monospace font)
    const charWidth = 8.4;
    const lineHeight = 21;
    
    return {
        left: 20 + currentLineLength * charWidth,
        top: 50 + currentLine * lineHeight
    };
};

// --- Resizer Logic ---
let isResizing = false;

resizer.addEventListener('mousedown', (e) => {
    isResizing = true;
    document.body.style.cursor = 'col-resize';
});

document.addEventListener('mousemove', (e) => {
    if (!isResizing) return;

    const containerWidth = container.offsetWidth;
    const newEditorWidth = (e.clientX / containerWidth) * 100;

    // Constraints
    if (newEditorWidth > 10 && newEditorWidth < 90) {
        editor.style.width = `${newEditorWidth}%`;
    }
});

document.addEventListener('mouseup', () => {
    if (isResizing) {
        isResizing = false;
        document.body.style.cursor = 'default';
    }
});

// --- Layout Toggling ---
const updateLayout = (mode) => {
    container.className = 'container ' + (mode === 'split' ? '' : `mode-${mode}`);
    
    [btnSplit, btnEditor, btnPreview].forEach(btn => btn.classList.remove('active'));
    if (mode === 'split') btnSplit.classList.add('active');
    else if (mode === 'editor') btnEditor.classList.add('active');
    else if (mode === 'preview') btnPreview.classList.add('active');
};

btnSplit.addEventListener('click', () => updateLayout('split'));
btnEditor.addEventListener('click', () => updateLayout('editor'));
btnPreview.addEventListener('click', () => updateLayout('preview'));

// Real-time preview update
editor.addEventListener('input', () => {
    const markdownText = editor.value;
    preview.innerHTML = marked.parse(markdownText);
    autoSave();
});

// Snippet popup trigger
editor.addEventListener('keydown', (e) => {
    const cursorPos = editor.selectionStart;
    const textBefore = editor.value.substring(0, cursorPos);
    
    // Check if popup is shown
    if (snippetPopup.classList.contains('show')) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === 'Escape') {
            e.preventDefault();
            if (handleSnippetNavigation(e.key)) return;
        }
        if (e.key === 'Escape') {
            hideSnippetPopup();
            return;
        }
    }
    
    // Trigger popup on '/' (check character before the slash)
    if (e.key === '/') {
        const charBeforeSlash = textBefore.length >= 2 ? textBefore[textBefore.length - 2] : '\n';
        // Show popup if '/' is at start of line or after whitespace
        if (charBeforeSlash === '\n' || charBeforeSlash === ' ' || textBefore.length < 2) {
            setTimeout(() => {
                showSnippetPopup(getCursorPosition());
            }, 0);
        }
    }
});

// Hide popup when clicking outside
document.addEventListener('click', (e) => {
    if (!snippetPopup.contains(e.target) && e.target !== editor) {
        hideSnippetPopup();
    }
});

// File Operations
const handleOpenFile = async () => {
    const result = await window.electronAPI.openFile();
    
    if (!result.canceled) {
        editor.value = result.content;
        currentFilePath = result.filePath;
        fileNameDisplay.textContent = result.filePath;
        editor.dispatchEvent(new Event('input'));
    }
};

const handleSaveFile = async () => {
    const content = editor.value;
    const result = await window.electronAPI.saveFile(content, currentFilePath);
    
    if (!result.canceled) {
        currentFilePath = result.filePath;
        fileNameDisplay.textContent = result.filePath;
        console.log('File saved successfully');
    }
};

const handleSaveAsFile = async () => {
    const content = editor.value;
    const result = await window.electronAPI.saveFile(content, null);
    
    if (!result.canceled) {
        currentFilePath = result.filePath;
        fileNameDisplay.textContent = result.filePath;
        console.log('File saved successfully as', result.filePath);
    }
};

// Menu Event Listeners
window.electronAPI.onMenuOpen(handleOpenFile);
window.electronAPI.onMenuSave(handleSaveFile);
window.electronAPI.onMenuSaveAs(handleSaveAsFile);

// Export Handlers
const handleExportPDF = async () => {
    const markdownText = editor.value;
    const htmlContent = marked.parse(markdownText);
    const result = await window.electronAPI.exportPDF(htmlContent);
    if (!result.canceled) {
        console.log('PDF exported to:', result.filePath);
    }
};

const handleExportEPUB = async () => {
    const markdownText = editor.value;
    const htmlContent = marked.parse(markdownText);
    const title = currentFilePath ? currentFilePath.split(/[\\/]/).pop().replace(/\.[^/.]+$/, "") : 'Untitled';
    const result = await window.electronAPI.exportEPUB(htmlContent, title);
    if (!result.canceled) {
        console.log('EPUB exported to:', result.filePath);
    }
};

window.electronAPI.onMenuExportPDF(handleExportPDF);
window.electronAPI.onMenuExportEPUB(handleExportEPUB);

// Export Button Logic
btnExport.addEventListener('click', (e) => {
    e.stopPropagation();
    const rect = btnExport.getBoundingClientRect();
    // Position the popup relative to the button
    // The popup is absolute positioned, so we need to set left/top
    // Assuming simple layout for now
    exportPopup.style.left = `${rect.left}px`;
    exportPopup.style.top = `${rect.bottom + 5}px`;
    exportPopup.classList.toggle('show');
});

// Use event delegation or direct listeners for popup items
document.getElementById('opt-pdf').addEventListener('click', () => {
    handleExportPDF();
    exportPopup.classList.remove('show');
});

document.getElementById('opt-epub').addEventListener('click', () => {
    handleExportEPUB();
    exportPopup.classList.remove('show');
});

// Close export popup when clicking outside
document.addEventListener('click', (e) => {
    if (exportPopup.classList.contains('show') && !exportPopup.contains(e.target) && e.target !== btnExport) {
        exportPopup.classList.remove('show');
    }
});

