const { ipcRenderer } = require('electron');

window.electronAPI = {
  openFileDialog: () => ipcRenderer.invoke('dialog:openFile'),
  openFolderDialog: () => ipcRenderer.invoke('dialog:openFolder'),
  saveFile: (path, content) => ipcRenderer.invoke('file:save', { path, content }),
  saveFileAs: (content) => ipcRenderer.invoke('file:saveAs', content),
  exportHTML: (html, defaultName) => ipcRenderer.invoke('file:exportHTML', { html, defaultName }),
  exportPDF: (html, defaultName) => ipcRenderer.invoke('file:exportPDF', { html, defaultName }),
  exportWord: (html, defaultName) => ipcRenderer.invoke('file:exportWord', { html, defaultName }),
  getExportStyles: (opts) => ipcRenderer.invoke('file:getExportStyles', opts),
  setLocale: (locale) => ipcRenderer.invoke('app:setLocale', locale),
  readDir: (dirPath) => ipcRenderer.invoke('fs:readDir', dirPath),
  readFile: (filePath) => ipcRenderer.invoke('fs:readFile', filePath),
  createFile: (dirPath, fileName) => ipcRenderer.invoke('fs:createFile', { dirPath, fileName }),
  createDir: (dirPath, dirName) => ipcRenderer.invoke('fs:createDir', { dirPath, dirName }),
  rename: (oldPath, newPath) => ipcRenderer.invoke('fs:rename', { oldPath, newPath }),
  delete: (filePath) => ipcRenderer.invoke('fs:delete', filePath),
  exists: (filePath) => ipcRenderer.invoke('fs:exists', filePath),
  saveAsset: (baseDir, name, data) => ipcRenderer.invoke('file:saveAsset', { baseDir, name, data }),
  getAssetsDir: () => ipcRenderer.invoke('file:getAssetsDir'),
  onMenuAction: (callback) => {
    const channels = ['menu:newFile', 'menu:openFile', 'menu:openFolder',
      'menu:save', 'menu:saveAs', 'menu:exportHTML', 'menu:exportPDF', 'menu:exportWord',
      'menu:focusMode', 'menu:typewriterMode', 'menu:outline'];
    channels.forEach(ch => ipcRenderer.on(ch, () => callback(ch)));
    ipcRenderer.on('menu:theme', (_, theme) => callback('menu:theme', theme));
    ipcRenderer.on('menu:locale', (_, locale) => callback('menu:locale', locale));
  },
  // 外部「打开方式 / 双击 / 拖入」传入的文件路径，由主进程推给渲染层
  onOpenPath: (callback) => {
    ipcRenderer.on('file:openPath', (_, filePath) => callback(filePath));
  }
};
