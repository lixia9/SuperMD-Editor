const { app, BrowserWindow, ipcMain, dialog, Menu } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;
// 窗口尚未就绪时收到的文件路径，待页面加载完成后补发
let pendingFilePath = null;

// 可打开的文本文件：Markdown 走即时渲染，其余按源码+预览模式打开
const MARKDOWN_EXT = ['md', 'markdown', 'mdx', 'txt'];
const CODE_EXT = [
  'html', 'htm', 'css', 'scss', 'less',
  'js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'vue',
  'json', 'json5', 'yaml', 'yml', 'toml', 'ini', 'conf', 'env',
  'xml', 'svg', 'csv', 'tsv',
  'py', 'java', 'kt', 'go', 'rs', 'rb', 'php', 'c', 'h', 'cpp', 'hpp', 'cs',
  'swift', 'm', 'sh', 'bash', 'zsh', 'bat', 'ps1',
  'sql', 'r', 'lua', 'pl', 'dart', 'scala', 'groovy',
  'gradle', 'make', 'cmake', 'dockerfile', 'tf',
  'log', 'properties', 'gitignore', 'editorconfig',
];
const OPENABLE_EXT = new Set([...MARKDOWN_EXT, ...CODE_EXT]);

function isOpenableMarkdown(p) {
  if (!p || typeof p !== 'string') return false;
  const abs = path.resolve(p);
  try {
    if (!fs.statSync(abs).isFile()) return false;
  } catch (e) {
    return false;
  }
  // 无扩展名的常见文本文件也放行（如 Dockerfile、Makefile、LICENSE）
  const base = path.basename(abs).toLowerCase();
  if (['dockerfile', 'makefile', 'license', 'readme', 'changelog', 'procfile'].includes(base)) return true;
  const m = /\.([a-z0-9]+)$/i.exec(abs);
  return !!m && OPENABLE_EXT.has(m[1].toLowerCase());
}

// 把文件交给渲染层打开；窗口没就绪就先记下来
function openMarkdownFile(filePath, { focus = true } = {}) {
  if (!isOpenableMarkdown(filePath)) return false;
  const abs = path.resolve(filePath);
  if (mainWindow && !mainWindow.isDestroyed() && mainWindow.webContents && !mainWindow.webContents.isLoading()) {
    mainWindow.webContents.send('file:openPath', abs);
    if (focus) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  } else {
    pendingFilePath = abs;
  }
  return true;
}

// 从命令行参数里找出第一个文档路径（Windows 打开方式 / 终端传参）
function fileFromArgv(argv) {
  return argv.slice(1).find(isOpenableMarkdown) || null;
}

// 单实例：再次双击文件时把文件交给已开窗口，而不是再开一个进程
const gotSingleLock = app.requestSingleInstanceLock();
if (!gotSingleLock) {
  app.quit();
} else {
  app.on('second-instance', (event, argv) => {
    const f = fileFromArgv(argv);
    if (f) openMarkdownFile(f);
    else if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

// macOS 的「打开方式 / 双击 / 拖到 Dock」走 open-file 事件
app.on('open-file', (event, filePath) => {
  event.preventDefault();
  if (app.isReady()) openMarkdownFile(filePath);
  else pendingFilePath = isOpenableMarkdown(filePath) ? path.resolve(filePath) : pendingFilePath;
});

function createWindow() {
  const isMac = process.platform === 'darwin';
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    ...(isMac ? { titleBarStyle: 'hiddenInset', trafficLightPosition: { x: 12, y: 12 } } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: false,
      nodeIntegration: true
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));
  mainWindow.setMenuBarVisibility(false);

  // 页面就绪后补发待打开的文件（启动时就带文件 / open-file 早于 ready 的情况）
  mainWindow.webContents.once('did-finish-load', () => {
    if (pendingFilePath) {
      const f = pendingFilePath;
      pendingFilePath = null;
      // 等渲染层 App 初始化完成再发，避免 setValue 早于编辑器创建
      setTimeout(() => openMarkdownFile(f), 800);
    }
  });

  // 把渲染层日志/错误转发到主进程终端，便于排查（可用环境变量 MD_EDITOR_DEBUG=1 打开 DevTools）
  mainWindow.webContents.on('console-message', (e, level, message, line, sourceId) => {
    if (process.env.MD_EDITOR_DEBUG) {
      console.log(`[renderer:${level}] ${message} (${sourceId}:${line})`);
    }
  });
  mainWindow.webContents.on('did-fail-load', (e, code, desc, url) => {
    console.error('[did-fail-load]', code, desc, url);
  });
  mainWindow.webContents.on('render-process-gone', (e, details) => {
    console.error('[render-process-gone]', details);
  });
  if (process.env.MD_EDITOR_DEBUG) mainWindow.webContents.openDevTools();

}

// ---- IPC: 文件系统操作 ----

// 打开文件选择对话框
ipcMain.handle('dialog:openFile', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: '所有支持的文本', extensions: OPENABLE_EXT.slice() },
      { name: 'Markdown', extensions: MARKDOWN_EXT },
      { name: '网页与样式', extensions: ['html', 'htm', 'css', 'scss', 'less'] },
      { name: '代码', extensions: ['js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'vue', 'py', 'java', 'go', 'rs', 'c', 'cpp', 'sh'] },
      { name: '数据与配置', extensions: ['json', 'yaml', 'yml', 'toml', 'ini', 'xml', 'csv', 'env'] },
      { name: '所有文件', extensions: ['*'] },
    ]
  });
  if (result.canceled) return null;
  const filePath = result.filePaths[0];
  const content = fs.readFileSync(filePath, 'utf-8');
  return { path: filePath, content };
});

// 打开文件夹
ipcMain.handle('dialog:openFolder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory']
  });
  if (result.canceled) return null;
  return result.filePaths[0];
});

// 保存文件
ipcMain.handle('file:save', async (event, { path: filePath, content }) => {
  fs.writeFileSync(filePath, content, 'utf-8');
  return true;
});

// 另存为
ipcMain.handle('file:saveAs', async (event, content) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: 'untitled.md',
    filters: [{ name: 'Markdown', extensions: ['md'] }]
  });
  if (result.canceled) return null;
  fs.writeFileSync(result.filePath, content, 'utf-8');
  return result.filePath;
});

// 读取目录内容
ipcMain.handle('fs:readDir', async (event, dirPath) => {
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    const files = entries
      .filter(e => !e.name.startsWith('.') && !['node_modules', 'dist', '.git'].includes(e.name))
      .map(e => ({
        name: e.name,
        path: path.join(dirPath, e.name),
        isDirectory: e.isDirectory()
      }))
      .sort((a, b) => {
        if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
        return a.name.localeCompare(b.name, 'zh');
      });
    return { success: true, files, dirPath };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// 读取文件内容
ipcMain.handle('fs:readFile', async (event, filePath) => {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    return { success: true, content };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// 创建新文件
ipcMain.handle('fs:createFile', async (event, { dirPath, fileName }) => {
  const filePath = path.join(dirPath, fileName);
  if (fs.existsSync(filePath)) return { success: false, error: '文件已存在' };
  fs.writeFileSync(filePath, '', 'utf-8');
  return { success: true, path: filePath };
});

// 创建新文件夹
ipcMain.handle('fs:createDir', async (event, { dirPath, dirName }) => {
  const dirPath2 = path.join(dirPath, dirName);
  if (fs.existsSync(dirPath2)) return { success: false, error: '文件夹已存在' };
  fs.mkdirSync(dirPath2);
  return { success: true, path: dirPath2 };
});

// 重命名
ipcMain.handle('fs:rename', async (event, { oldPath, newPath }) => {
  try {
    fs.renameSync(oldPath, newPath);
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// 删除
ipcMain.handle('fs:delete', async (event, filePath) => {
  try {
    if (fs.statSync(filePath).isDirectory()) {
      fs.rmSync(filePath, { recursive: true });
    } else {
      fs.unlinkSync(filePath);
    }
    return { success: true };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// 检查路径是否存在
ipcMain.handle('fs:exists', async (event, filePath) => {
  return fs.existsSync(filePath);
});

// 保存图片等资源到文档同级 assets/ 目录
ipcMain.handle('file:saveAsset', async (event, { baseDir, name, data }) => {
  try {
    const assetsDir = path.join(baseDir, 'assets');
    if (!fs.existsSync(assetsDir)) fs.mkdirSync(assetsDir, { recursive: true });
    // 清洗文件名，保留扩展名，避免覆盖
    const ext = path.extname(name);
    const base = (name.replace(ext, '') || 'image').replace(/[^\w\u4e00-\u9fa5-]/g, '_');
    let target = path.join(assetsDir, base + ext);
    let n = 1;
    while (fs.existsSync(target)) {
      target = path.join(assetsDir, `${base}-${n}${ext}`);
      n++;
    }
    fs.writeFileSync(target, Buffer.from(data));
    return { success: true, path: target, relative: 'assets/' + path.basename(target) };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

// 未命名文档时图片的兜底存放目录（用户桌面）
ipcMain.handle('file:getAssetsDir', async () => {
  try {
    return app.getPath('desktop');
  } catch (err) {
    return null;
  }
});

// 导出 HTML
ipcMain.handle('file:exportHTML', async (event, { html, defaultName }) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: defaultName || 'export.html',
    filters: [{ name: 'HTML', extensions: ['html'] }]
  });
  if (result.canceled) return null;
  fs.writeFileSync(result.filePath, html, 'utf-8');
  return result.filePath;
});

// 导出 PDF
ipcMain.handle('file:exportPDF', async (event, { html, defaultName }) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: defaultName || 'export.pdf',
    filters: [{ name: 'PDF', extensions: ['pdf'] }]
  });
  if (result.canceled) return null;
  // 使用隐藏窗口打印 PDF
  const win = new BrowserWindow({
    show: false,
    webPreferences: { offscreen: true }
  });
  win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  await new Promise(resolve => win.webContents.once('did-finish-load', resolve));
  const pdfData = await win.webContents.printToPDF({
    marginsType: 0,
    printBackground: true,
    pageSize: 'A4'
  });
  fs.writeFileSync(result.filePath, pdfData);
  win.close();
  return result.filePath;
});

// 导出 Word（HTML 存为 .doc，Word/WPS 可直接打开编辑）
ipcMain.handle('file:exportWord', async (event, { html, defaultName }) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: defaultName || 'export.doc',
    filters: [{ name: 'Word', extensions: ['doc'] }]
  });
  if (result.canceled) return null;
  fs.writeFileSync(result.filePath, html, 'utf-8');
  return result.filePath;
});

// 导出用样式：读取本地 KaTeX / highlight.js / 内容主题 CSS，并把 KaTeX 字体内联成 data URI
// 目的：导出的 HTML / PDF 完全自包含，公式与代码配色不依赖外部资源
function inlineFonts(css, cssDir) {
  return css.replace(/url\((['"]?)([^'")]+\.(woff2|woff|ttf|otf|eot))\1\)/gi, (m, q, rel) => {
    const abs = path.resolve(cssDir, rel);
    try {
      const buf = fs.readFileSync(abs);
      const ext = path.extname(abs).slice(1).toLowerCase();
      const mime = { woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf', eot: 'application/vnd.ms-fontobject' }[ext] || 'application/octet-stream';
      return `url(data:${mime};base64,${buf.toString('base64')})`;
    } catch (e) {
      return m;
    }
  });
}

ipcMain.handle('file:getExportStyles', async (event, { dark }) => {
  try {
    const dist = path.join(__dirname, 'node_modules', 'vditor', 'dist');
    const read = (rel) => {
      const abs = path.join(dist, rel);
      if (!abs.startsWith(dist) || !fs.existsSync(abs)) return '';
      return { css: fs.readFileSync(abs, 'utf-8'), dir: path.dirname(abs) };
    };
    let out = '';
    const katex = read(path.join('js', 'katex', 'katex.min.css'));
    if (katex) out += inlineFonts(katex.css, katex.dir) + '\n';
    const hljs = read(path.join('js', 'highlight.js', 'styles', dark ? 'github-dark.min.css' : 'github.min.css'));
    if (hljs) out += hljs.css + '\n';
    const content = read(path.join('css', 'content-theme', dark ? 'dark.css' : 'light.css'));
    if (content) out += content.css + '\n';
    return { success: true, css: out };
  } catch (err) {
    return { success: false, error: err.message, css: '' };
  }
});

// ---- 原生菜单国际化 ----
let currentLocale = 'zh_CN';

const MENU_TEXT = {
  zh_CN: {
    file: '文件', newFile: '新建文件', openFile: '打开文件...', openFolder: '打开文件夹...',
    save: '保存', saveAs: '另存为...', sep: '', exportHTML: '导出 HTML', exportPDF: '导出 PDF',
    exportWord: '导出 Word', edit: '编辑', view: '视图', help: '帮助',
    focusMode: '专注模式', typewriterMode: '打字机模式', outline: '大纲 / 目录',
    theme: '主题', themeLight: '亮色', themeDark: '暗色', themeSepia: '护眼', themeGithub: 'GitHub',
    about: '关于', aboutTitle: '关于 SuperMD Editor', aboutMsg: 'SuperMD Editor v1.0.0',
    aboutDetail: '作者：李晓龙\n邮箱：380636311@qq.com',
    language: '语言',
  },
  en_US: {
    file: 'File', newFile: 'New File', openFile: 'Open File...', openFolder: 'Open Folder...',
    save: 'Save', saveAs: 'Save As...', sep: '', exportHTML: 'Export HTML', exportPDF: 'Export PDF',
    exportWord: 'Export Word', edit: 'Edit', view: 'View', help: 'Help',
    focusMode: 'Focus Mode', typewriterMode: 'Typewriter Mode', outline: 'Outline',
    theme: 'Theme', themeLight: 'Light', themeDark: 'Dark', themeSepia: 'Sepia', themeGithub: 'GitHub',
    about: 'About', aboutTitle: 'About SuperMD Editor', aboutMsg: 'SuperMD Editor v1.0.0',
    aboutDetail: 'Author: Xiaolong Li\nEmail: 380636311@qq.com',
    language: 'Language',
  },
};

function mt(key) {
  const d = MENU_TEXT[currentLocale] || MENU_TEXT.zh_CN;
  return d[key] !== undefined ? d[key] : key;
}

// 渲染层切换语言时同步重建原生菜单
ipcMain.handle('app:setLocale', async (event, locale) => {
  if (!MENU_TEXT[locale]) return false;
  currentLocale = locale;
  buildMenu();
  return true;
});

// ---- 应用菜单 ----
function buildMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac ? [{
      label: app.name,
      submenu: [
        { role: 'about' },
        { type: 'separator' },
        { role: 'services' },
        { type: 'separator' },
        { role: 'hide' },
        { role: 'hideOthers' },
        { role: 'unhide' },
        { type: 'separator' },
        { role: 'quit' }
      ]
    }] : []),
    {
      label: mt('file'),
      submenu: [
        {
          label: mt('newFile'),
          accelerator: 'Cmd+N',
          click: () => mainWindow.webContents.send('menu:newFile')
        },
        {
          label: mt('openFile'),
          accelerator: 'Cmd+O',
          click: () => mainWindow.webContents.send('menu:openFile')
        },
        {
          label: mt('openFolder'),
          accelerator: 'Cmd+Shift+O',
          click: () => mainWindow.webContents.send('menu:openFolder')
        },
        { type: 'separator' },
        {
          label: mt('save'),
          accelerator: 'Cmd+S',
          click: () => mainWindow.webContents.send('menu:save')
        },
        {
          label: mt('saveAs'),
          accelerator: 'Cmd+Shift+S',
          click: () => mainWindow.webContents.send('menu:saveAs')
        },
        { type: 'separator' },
        {
          label: mt('exportHTML'),
          click: () => mainWindow.webContents.send('menu:exportHTML')
        },
        {
          label: mt('exportPDF'),
          click: () => mainWindow.webContents.send('menu:exportPDF')
        },
        {
          label: mt('exportWord'),
          click: () => mainWindow.webContents.send('menu:exportWord')
        },
        ...(isMac ? [{ role: 'close' }] : [{ role: 'quit' }])
      ]
    },
    {
      label: mt('edit'),
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' }
      ]
    },
    {
      label: mt('view'),
      submenu: [
        {
          label: mt('focusMode'),
          accelerator: 'Cmd+Shift+F',
          click: () => mainWindow.webContents.send('menu:focusMode')
        },
        {
          label: mt('typewriterMode'),
          accelerator: 'Cmd+Shift+T',
          click: () => mainWindow.webContents.send('menu:typewriterMode')
        },
        {
          label: mt('outline'),
          accelerator: 'Cmd+Shift+L',
          click: () => mainWindow.webContents.send('menu:outline')
        },
        {
          label: mt('theme'),
          submenu: [
            { label: mt('themeLight'), click: () => mainWindow.webContents.send('menu:theme', 'light') },
            { label: mt('themeDark'), click: () => mainWindow.webContents.send('menu:theme', 'dark') },
            { label: mt('themeSepia'), click: () => mainWindow.webContents.send('menu:theme', 'sepia') },
            { label: mt('themeGithub'), click: () => mainWindow.webContents.send('menu:theme', 'github') }
          ]
        },
        {
          label: mt('language'),
          submenu: [
            { label: '简体中文', type: 'checkbox', checked: currentLocale === 'zh_CN', click: () => { currentLocale = 'zh_CN'; buildMenu(); mainWindow.webContents.send('menu:locale', 'zh_CN'); } },
            { label: 'English', type: 'checkbox', checked: currentLocale === 'en_US', click: () => { currentLocale = 'en_US'; buildMenu(); mainWindow.webContents.send('menu:locale', 'en_US'); } }
          ]
        },
        { type: 'separator' },
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    {
      label: mt('help'),
      submenu: [
        {
          label: mt('about'),
          click: () => {
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: mt('aboutTitle'),
              message: mt('aboutMsg'),
              detail: mt('aboutDetail')
            });
          }
        }
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  createWindow();
  buildMenu();
  // 启动时直接带文件（Windows「打开方式」、终端 `SuperMD xxx.md`）
  const startFile = fileFromArgv(process.argv);
  if (startFile) openMarkdownFile(startFile);
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
