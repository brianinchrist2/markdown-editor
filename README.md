# Markdown Editor

A modern, lightweight Markdown editor built with Electron, featuring real-time preview, auto-save, and slash commands.

## Features

- **Real-time Preview**: See your Markdown rendered as you type.
- **Slash Commands (`/`)**: Quickly insert Markdown snippets using the `/` trigger.
- **Auto-save**: Your work is automatically saved every 2 seconds after changes.
- **Export Options**: Export your Markdown documents directly to **PDF** and **EPUB**.
- **Flexible Layouts**:
  - **Split Mode**: Editor and preview side-by-side.
  - **Editor Mode**: Focused writing experience.
  - **Preview Mode**: Clean reading view.
- **Adjustable Resizer**: Drag the divider to resize the editor and preview panes.

## Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/brianinchrist2/markdown-editor.git
   ```
2. Navigate to the project directory:
   ```bash
   cd markdown-editor
   ```
3. Install dependencies:
   ```bash
   npm install
   ```

## Usage

Start the application:
```bash
npm start
```

### Slash Commands
Type `/` in the editor to open the snippet popup. Use the arrow keys and `Enter` to select a snippet or click on an item directly.

## Development

- **Framework**: Electron
- **Markdown Rendering**: marked
- **E-book Export**: nodepub

## License

ISC License. See the [LICENSE](LICENSE) file for more information.
