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
    const mdFiles = files.filter(f => !f.isDirectory && this.isMarkdownFile(f.name));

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
    el.className = 'tree-item' + (isDir ? ' tree-dir' : ' tree-file');
    el.dataset.path = item.path;
    el.dataset.name = item.name;

    if (isDir && this.expandedDirs.has(item.path)) {
      el.classList.add('expanded');
    }

    // 图标
    const icon = document.createElement('span');
    icon.className = 'tree-icon';
    if (isDir) {
      icon.innerHTML = this.expandedDirs.has(item.path)
        ? '<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M2 5v8a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V5.5L9.5 2H3a1 1 0 0 0-1 1z" fill="currentColor" opacity="0.6"/></svg>'
        : '<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M2 5v8a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V5.5L9.5 2H3a1 1 0 0 0-1 1z" fill="currentColor" opacity="0.6"/></svg>';
    } else {
      icon.innerHTML = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none"><path d="M4 1.5H2.5a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V5.5L10.5 1.5H4z" fill="currentColor" opacity="0.6"/><path d="M4 1.5V5h4" stroke="currentColor" stroke-width="1"/></svg>';
    }
    el.appendChild(icon);

    // 展开箭头（仅文件夹）
    if (isDir) {
      const chevron = document.createElement('span');
      chevron.className = 'tree-chevron';
      chevron.innerHTML = '<svg width="10" height="10" viewBox="0 0 16 16" fill="none"><path d="M6 4l4 4-4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      el.appendChild(chevron);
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

    const result = await window.electronAPI.createFile(this.currentDir, fileName);
    if (result.success) {
      await this.loadDirectory(this.currentDir);
      const fileItem = { path: result.path, name: fileName, isDirectory: false };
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
        } else {
          alert(result.error);
        }
      }
    }
  }

  isMarkdownFile(name) {
    return /\.(md|markdown|txt|mdx)$/i.test(name);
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
