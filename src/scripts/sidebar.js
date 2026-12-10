/**
 * 文件树侧边栏管理
 */
class FileTree {
  constructor(treeEl, footerEl, callbacks) {
    this.treeEl = treeEl;
    this.footerEl = footerEl;
    this.callbacks = callbacks || {};
    this.currentDir = null;
    this.expandedDirs = new Set();
    this.activeFile = null;
    this.contextMenuTarget = null;

    this.init();
  }

  init() {
    // 打开文件（单个）
    const btnOpenFile = document.getElementById('btn-open-file');
    if (btnOpenFile) btnOpenFile.addEventListener('click', () => {
      if (window.app && window.app.openFileDialog) window.app.openFileDialog();
    });
    // 新建文件
    document.getElementById('btn-new-file').addEventListener('click', () => this.newFile());
    // 打开文件夹
    document.getElementById('btn-open-folder').addEventListener('click', () => this.openFolder());

    // 右键菜单
    document.addEventListener('click', () => this.hideContextMenu());
    document.getElementById('context-menu').addEventListener('click', (e) => {
      const item = e.target.closest('.context-item');
      if (item) {
        this.handleContextAction(item.dataset.action);
      }
    });
  }

  // 语言切换后刷新树内文案（空状态、底部路径占位）
  refreshLabels() {
    if (!this.currentDir) {
      this.footerEl.textContent = I18N.t('sidebar.noFolder');
      this.treeEl.innerHTML = '<div class="empty-state">' + I18N.t('sidebar.empty') + '</div>';
    } else {
      this.footerEl.textContent = this.currentDir;
      this.loadDirectory(this.currentDir);
    }
  }

  async openFolder() {
    try {
      const dirPath = await window.electronAPI.openFolderDialog();
      if (!dirPath) return;
      await this.loadDirectory(dirPath);
    } catch(e) {
      console.error('打开文件夹失败:', e);
      alert(I18N.t('sidebar.openFolderFail') + ': ' + e.message);
    }
  }

  async loadDirectory(dirPath) {
    try {
      const result = await window.electronAPI.readDir(dirPath);
      if (!result.success) {
        console.error('读取目录失败:', result.error);
        this.treeEl.innerHTML = '<div class="empty-state">' + I18N.t('sidebar.readDirFail') + ': ' + result.error + '</div>';
        return;
      }

      this.currentDir = dirPath;
      this.expandedDirs.clear();
      this.footerEl.textContent = dirPath;
      this.renderTree(result.files, dirPath);
      console.log('目录已加载:', dirPath, '文件数:', result.files.length);
    } catch(e) {
      console.error('loadDirectory error:', e);
      this.treeEl.innerHTML = '<div class="empty-state">' + I18N.t('sidebar.loadFail') + ': ' + e.message + '</div>';
    }
  }

  renderTree(files, basePath) {
    this.treeEl.innerHTML = '';

    if (files.length === 0) {
      this.treeEl.innerHTML = '<div class="empty-state">' + I18N.t('sidebar.emptyFolder') + '</div>';
      return;
    }

    // 只显示一层（非递归展开）
    const dirs = files.filter(f => f.isDirectory);
    const mdFiles = files.filter(f => !f.isDirectory && this.isTextFile(f.name));

    // 渲染文件夹
    dirs.forEach(dir => {
      const item = this.createTreeItem(dir, true, basePath);
      this.treeEl.appendChild(item);
    });

    // 渲染 Markdown 文件
    mdFiles.forEach(file => {
      const item = this.createTreeItem(file, false, basePath);
      this.treeEl.appendChild(item);
    });
  }

  createTreeItem(item, isDir, basePath) {
    const el = document.createElement('div');
    el.className = 'tree-item' + (isDir ? ' tree-dir' : (this.isMarkdownFile(item.name) ? ' tree-file' : ' tree-file tree-code'));
    el.dataset.path = item.path;
    el.dataset.name = item.name;

    if (isDir && this.expandedDirs.has(item.path)) {
      el.classList.add('expanded');
    }

    // 图标
    const icon = document.createElement('span');
    icon.className = 'tree-icon';
    if (isDir) {
      const open = this.expandedDirs.has(item.path);
      icon.innerHTML = open
        ? '<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M1.75 4.2A1 1 0 0 1 2.75 3.2h3.1l1.5 1.4h4.9a1 1 0 0 1 1 1V6.4" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M2.2 6.6h12.3a.6.6 0 0 1 .58.75l-1.1 4.3a1 1 0 0 1-.97.75H1.7a1 1 0 0 1-.98-.8L.5 7.3a.6.6 0 0 1 .58-.7h1.12z" fill="currentColor" fill-opacity="0.22" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>'
        : '<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M1.6 4.1a1 1 0 0 1 1-1h3.1L7.2 4.5h6.2a1 1 0 0 1 1 1v6.4a1 1 0 0 1-1 1H2.6a1 1 0 0 1-1-1V4.1z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>';
    } else {
      icon.innerHTML = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><path d="M4.2 1.8h5.1l2.9 2.9v7.5a1 1 0 0 1-1 1H4.2a1 1 0 0 1-1-1V2.8a1 1 0 0 1 1-1z" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round"/><path d="M9.2 1.9v3h2.9" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round"/><path d="M5.6 8.2h4.6M5.6 10.4h3.2" stroke="currentColor" stroke-width="1.15" stroke-linecap="round" opacity="0.75"/></svg>';
    }
    el.appendChild(icon);

    // 展开箭头（仅文件夹）：放在最前，符合 VSCode / Typora 的缩进习惯
    if (isDir) {
      const chevron = document.createElement('span');
      chevron.className = 'tree-chevron';
      chevron.innerHTML = '<svg width="9" height="9" viewBox="0 0 16 16" fill="none"><path d="M6 3.5 10.5 8 6 12.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      el.appendChild(chevron);
    } else {
      // 文件行用等宽占位，保证图标与文件夹列对齐
      const spacer = document.createElement('span');
      spacer.className = 'tree-chevron';
      spacer.style.visibility = 'hidden';
      el.appendChild(spacer);
    }

    // 名称
    const name = document.createElement('span');
    name.className = 'tree-name';
    name.textContent = item.name;
    el.appendChild(name);

    // 点击事件
    el.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isDir) {
        this.toggleDir(el, item);
      } else {
        this.openFile(item);
      }
    });

    // 右键菜单
    el.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.showContextMenu(e.clientX, e.clientY, item);
    });

    return el;
  }

  async toggleDir(el, dir) {
    if (this.expandedDirs.has(dir.path)) {
      this.expandedDirs.delete(dir.path);
      el.classList.remove('expanded');
      // 移除子项
      const children = el.nextElementSibling;
      if (children && children.classList.contains('tree-children')) {
        children.remove();
      }
    } else {
      this.expandedDirs.add(dir.path);
      el.classList.add('expanded');

      // 加载子目录内容
      const result = await window.electronAPI.readDir(dir.path);
      if (result.success) {
        const childContainer = document.createElement('div');
        childContainer.className = 'tree-children';
        result.files.forEach(item => {
          childContainer.appendChild(this.createTreeItem(item, item.isDirectory, dir.path));
        });
        el.after(childContainer);
      }
    }
  }

  async openFile(file) {
    // 标记活动文件
    document.querySelectorAll('.tree-item.active').forEach(el => el.classList.remove('active'));
    const fileEl = this.treeEl.querySelector(`[data-path="${file.path}"]`);
    if (fileEl) fileEl.classList.add('active');
    this.activeFile = file.path;

    try {
      const result = await window.electronAPI.readFile(file.path);
      if (result.success) {
        console.log('文件已读取:', file.name, '长度:', result.content.length);
        if (this.callbacks.onOpenFile) {
          this.callbacks.onOpenFile(file.path, result.content, file.name);
        }
      } else {
        console.error('读取文件失败:', result.error);
        alert(I18N.t('sidebar.readFail') + ': ' + result.error);
      }
    } catch(e) {
      console.error('openFile error:', e);
      alert(I18N.t('sidebar.openFail') + ': ' + e.message);
    }
  }

  async newFile() {
    if (!this.currentDir) {
      await this.openFolder();
      if (!this.currentDir) return;
    }

    const fileName = await this.prompt(I18N.t('sidebar.promptNewFile'), I18N.t('sidebar.promptDefault'));
    if (!fileName) return;
    // 没写扩展名时自动补 .md，避免建出无后缀文件
    const name = /\.[a-z0-9]+$/i.test(fileName.trim()) ? fileName.trim() : fileName.trim() + '.md';

    const result = await window.electronAPI.createFile(this.currentDir, name);
    if (result.success) {
      await this.loadDirectory(this.currentDir);
      const fileItem = { path: result.path, name, isDirectory: false };
      this.openFile(fileItem);
    } else {
      alert(result.error);
    }
  }

  showContextMenu(x, y, item) {
    this.contextMenuTarget = item;
    const menu = document.getElementById('context-menu');
    menu.style.display = 'block';
    menu.style.left = x + 'px';
    menu.style.top = y + 'px';

    // 调整位置防止溢出
    const rect = menu.getBoundingClientRect();
    if (rect.right > window.innerWidth) {
      menu.style.left = (window.innerWidth - rect.width - 10) + 'px';
    }
    if (rect.bottom > window.innerHeight) {
      menu.style.top = (window.innerHeight - rect.height - 10) + 'px';
    }
  }

  hideContextMenu() {
    document.getElementById('context-menu').style.display = 'none';
  }

  async handleContextAction(action) {
    this.hideContextMenu();
    if (!this.contextMenuTarget) return;

    const item = this.contextMenuTarget;

    if (action === 'rename') {
      const newName = await this.prompt(I18N.t('sidebar.renamePrompt'), item.name);
      if (!newName || newName === item.name) return;

      const dir = item.isDirectory ? item.path : item.path.split('/').slice(0, -1).join('/');
      const newPath = item.isDirectory ? newName : dir + '/' + newName;
      const result = await window.electronAPI.rename(item.path, newPath);
      if (result.success) {
        await this.loadDirectory(this.currentDir);
      } else {
        alert(result.error);
      }
    } else if (action === 'delete') {
      if (confirm(I18N.t('sidebar.deleteConfirm') + ' "' + item.name + '"?')) {
        const result = await window.electronAPI.delete(item.path);
        if (result.success) {
          if (this.activeFile === item.path) {
            this.activeFile = null;
            if (this.callbacks.onCloseFile) this.callbacks.onCloseFile();
          }
          await this.loadDirectory(this.currentDir);
    } else if (!this.isMarkdownFile(item.name)) {
      // 代码/网页/配置文件：用尖括号图标，与 Markdown 文档区分
      icon.innerHTML = '<svg width="15" height="15" viewBox="0 0 16 16" fill="none"><rect x="1.6" y="2.4" width="12.8" height="11.2" rx="2" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="1.15"/><path d="M6.2 6.4 4.2 8l2 1.6M9.8 6.4 11.8 8l-2 1.6" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    } else {
          alert(result.error);
        }
      }
    }
  }

  // 可打开的文本文件（与主进程 OPENABLE_EXT 保持一致）
  isTextFile(name) {
    if (/^(dockerfile|makefile|license|readme|changelog|procfile)$/i.test(name)) return true;
    return /\.(md|markdown|mdx|txt|html?|css|scss|less|js|mjs|cjs|jsx|ts|tsx|vue|json5?|ya?ml|toml|ini|conf|env|xml|svg|tsv|csv|py|java|kt|go|rs|rb|php|c|h|cpp|hpp|cs|swift|m|ba|z|sh|bash|zsh|bat|ps1|sql|r|lua|pl|dart|scala|groovy|gradle|make|cmake|tf|log|properties|gitignore|editorconfig)$/i.test(name);
  }

  isMarkdownFile(name) {
    return /\.(md|markdown|mdx|txt)$/i.test(name);
  }

  prompt(title, defaultValue) {
    return new Promise(resolve => {
      const overlay = document.getElementById('prompt-overlay');
      const message = document.getElementById('prompt-message');
      const input = document.getElementById('prompt-text-input');
      const okBtn = document.getElementById('prompt-ok');
      const cancelBtn = document.getElementById('prompt-cancel');

      message.textContent = title;
      input.value = defaultValue || '';
      overlay.style.display = 'flex';
      input.focus();
      input.select();

      const cleanup = () => {
        overlay.style.display = 'none';
        okBtn.removeEventListener('click', onOk);
        cancelBtn.removeEventListener('click', onCancel);
        input.removeEventListener('keydown', onKey);
      };

      const onOk = () => { cleanup(); resolve(input.value); };
      const onCancel = () => { cleanup(); resolve(null); };
      const onKey = (e) => {
        if (e.key === 'Enter') onOk();
        if (e.key === 'Escape') onCancel();
      };

      okBtn.addEventListener('click', onOk);
      cancelBtn.addEventListener('click', onCancel);
      input.addEventListener('keydown', onKey);
    });
  }
}

window.FileTree = FileTree;
