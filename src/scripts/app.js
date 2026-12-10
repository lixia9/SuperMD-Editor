/**
 * 应用主逻辑：基于 Vditor 的 IR（即时渲染）编辑内核
 * 负责：编辑、工具栏、主题、专注/打字机、自动保存、导出、图片落地、文件操作
 */
class App {
  constructor() {
    this.vditor = null;
    this.fileTree = null;
    this.currentFilePath = null;
    this.appName = 'SuperMD Editor';
    this.currentFileName = I18N.t('untitled');
    this.focusMode = false;
    this.typewriterMode = false;
    this.autoSaveTimer = null;
    this.ready = false;
    this.themes = ['light', 'dark', 'sepia', 'github'];
    this.currentTheme = 'light';

    // 本地资源目录（供 Vditor 离线加载 katex/highlight 等）
    this.cdn = '../node_modules/vditor';

    // 欢迎文档随语言切换
    this.welcome = I18N.t('welcome');
    this.showingWelcome = true;

    this.init();
  }

  init() {
    try {
      if (typeof Vditor === 'undefined') {
        throw new Error(I18N.t('err.vditorMissing'));
      }
      this.createEditor();
      this.bindHeader();
      this.bindShortcuts();
      this.bindMenuActions();
      this.bindOpenPath();
      this.bindFocusHighlight();
    } catch (e) {
      console.error('应用初始化失败:', e);
      const el = document.getElementById('editor-container');
      if (el) el.innerHTML = '<p style="color:#ff4444;padding:24px;font-size:14px">' + I18N.t('app.initFail') + ': ' + e.message + '</p>';
    }
  }

  // ===== 创建 Vditor 编辑器（IR 即时渲染模式）=====
  createEditor() {
    const self = this;
    this.vditor = new Vditor('vditor', {
      cdn: this.cdn,
      mode: 'ir',
      theme: 'classic',
      lang: I18N.locales[I18N.current].vditorLang,
      height: '100%',
      placeholder: I18N.t('editor.placeholder'),
      icon: 'ant',
      typewriterMode: false,
      toolbarConfig: { pin: true },
      preview: {
        hljs: { style: 'github', lineNumber: false },
        theme: { current: 'light' },
        actions: [],
      },
      outline: { enable: false, position: 'left' },
      cache: { enable: false },
      counter: { enable: false },
      // 顶栏工具按钮：常见格式化 + 编辑模式 + 大纲
      toolbar: [
        'head', 'bold', 'italic', 'strike', '|',
        'line-code', 'code', 'inline-code', '|',
        'link', 'image', 'table', 'quote', '|',
        'list', 'ordered-list', 'check', 'line', 'emoji', '|',
        'outline', 'edit-mode', 'both', 'fullscreen', '|',
        'undo', 'redo',
      ],
      // 顶栏图片按钮：直接打开本地选图，走 handleImageFiles 落地到 assets/
      upload: {
        handler: (files) => { if (files && files.length) self.handleImageFiles(files); return null; },
      },
      input: () => {
        self.onContentChanged();
        if (self.focusMode) self.refreshFocusHighlight();
      },
      paste: (event) => {
        // 粘贴图片：拦截并落地到本地，避免走 Vditor 远程上传
        const files = (event.clipboardData && event.clipboardData.files)
          ? Array.from(event.clipboardData.files) : [];
        const images = files.filter(f => f.type && f.type.startsWith('image/'));
        if (images.length) {
          event.preventDefault();
          event.stopPropagation();
          self.handleImageFiles(images);
        }
      },
      after: () => {
        self.ready = true;
        self.vditor.setValue(self.welcome, true);
        self.markSaved();
        self.setupDropHandler();
        // 关键：初始化后立即建立焦点与光标，否则未聚焦前点加粗/斜体不生效
        setTimeout(() => { try { self.vditor.focus(); } catch (e) {} }, 150);
        console.log('编辑器初始化完成');
      },
    });
  }

  // 拖拽图片落地
  setupDropHandler() {
    const root = this.editorRoot();
    if (!root) return;
    root.addEventListener('dragover', (e) => { e.preventDefault(); });
    root.addEventListener('drop', (e) => {
      const files = (e.dataTransfer && e.dataTransfer.files)
        ? Array.from(e.dataTransfer.files) : [];
      const images = files.filter(f => f.type && f.type.startsWith('image/'));
      if (images.length) {
        e.preventDefault();
        e.stopPropagation();
        this.handleImageFiles(images);
      }
    });
  }

  editorRoot() {
    return document.querySelector('.vditor-ir .vditor-reset')
        || document.querySelector('.vditor-wysiwyg .vditor-reset')
        || document.querySelector('.vditor .vditor-reset');
  }

  // 把图片写入文档同级 assets/ 目录，并在光标处插入 markdown
  async handleImageFiles(files) {
    try {
      const baseDir = this.currentFilePath
        ? this.currentFilePath.replace(/[/\\][^/\\]+$/, '')
        : await window.electronAPI.getAssetsDir();
      if (!baseDir) { this.showStatus(I18N.t('status.noImageDir')); return; }
      for (const file of files) {
        const buf = await file.arrayBuffer();
        const data = Array.from(new Uint8Array(buf));
        const result = await window.electronAPI.saveAsset(baseDir, file.name, data);
        if (result && result.success) {
          const rel = result.relative || result.path;
          this.vditor.insertValue('![(' + file.name + ')](' + rel + ')', false);
          this.onContentChanged();
        } else {
          this.showStatus(I18N.t('status.imageSaveFail') + ': ' + (result && result.error || result));
        }
      }
    } catch (e) {
      console.error('图片落地失败:', e);
      this.showStatus(I18N.t('status.imageSaveFail') + ': ' + e.message);
    }
  }

  // ===== 顶部精简栏 =====
  bindHeader() {
    const langSel = document.getElementById('lang-select');
    if (langSel) {
      langSel.value = I18N.current;
      langSel.addEventListener('change', (e) => this.changeLocale(e.target.value));
    }
    document.getElementById('theme-select').addEventListener('change', (e) => {
      this.setTheme(e.target.value);
    });
    document.getElementById('btn-focus-mode').addEventListener('click', () => this.toggleFocusMode());
    document.getElementById('btn-typewriter').addEventListener('click', () => this.toggleTypewriterMode());
    document.getElementById('btn-export-html').addEventListener('click', () => this.exportHTML());
    document.getElementById('btn-export-pdf').addEventListener('click', () => this.exportPDF());
    const ew = document.getElementById('btn-export-word');
    if (ew) ew.addEventListener('click', () => this.exportWord());
  }

  // ===== 快捷键 =====
  bindShortcuts() {
    document.addEventListener('keydown', (e) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 's' && !e.shiftKey) { e.preventDefault(); this.save(); return; }
      if (mod && e.shiftKey && e.key.toLowerCase() === 's') { e.preventDefault(); this.saveAs(); return; }
      if (mod && e.key.toLowerCase() === 'n' && !e.shiftKey) { e.preventDefault(); this.newFile(); return; }
      if (mod && e.key.toLowerCase() === 'o' && !e.shiftKey) { e.preventDefault(); this.openFileDialog(); return; }
      if (mod && e.shiftKey && e.key.toLowerCase() === 'o') { e.preventDefault(); this.fileTree && this.fileTree.openFolder(); return; }
      if (mod && e.shiftKey && e.key.toLowerCase() === 'f') { e.preventDefault(); this.toggleFocusMode(); return; }
      if (mod && e.shiftKey && e.key.toLowerCase() === 't') { e.preventDefault(); this.toggleTypewriterMode(); return; }
      // Cmd+Shift+L 大纲（Vditor 工具栏也有，这里再给一个直接开关）
      if (mod && e.shiftKey && e.key.toLowerCase() === 'l') { e.preventDefault(); this.toggleOutline(); return; }
    });
  }

  // ===== 系统菜单事件 =====
  bindMenuActions() {
    window.electronAPI.onMenuAction((action, data) => {
      switch (action) {
        case 'menu:newFile': this.newFile(); break;
        case 'menu:openFile': this.openFileDialog(); break;
        case 'menu:openFolder': this.fileTree && this.fileTree.openFolder(); break;
        case 'menu:save': this.save(); break;
        case 'menu:saveAs': this.saveAs(); break;
        case 'menu:exportHTML': this.exportHTML(); break;
        case 'menu:exportPDF': this.exportPDF(); break;
        case 'menu:exportWord': this.exportWord(); break;
        case 'menu:focusMode': this.toggleFocusMode(); break;
        case 'menu:typewriterMode': this.toggleTypewriterMode(); break;
        case 'menu:outline': this.toggleOutline(); break;
        case 'menu:theme': this.setTheme(data); break;
        case 'menu:locale': this.changeLocale(data); break;
      }
    });
  }

  // ===== 外部传入的文件（打开方式 / 双击 / 拖入 Dock）=====
  bindOpenPath() {
    if (!window.electronAPI || !window.electronAPI.onOpenPath) return;
    window.electronAPI.onOpenPath(async (filePath) => {
      if (!filePath) return;
      try {
        const result = await window.electronAPI.readFile(filePath);
        if (!result.success) { alert(I18N.t('sidebar.readFail') + ': ' + result.error); return; }
        const name = filePath.split(/[/\\]/).pop();
        console.log('外部文件已打开:', name);
        // 编辑器还没就绪时先暂存，after 回调会写入
        this.openFile(filePath, result.content, name);
        if (this.fileTree) {
          const dir = filePath.replace(/[/\\][^/\\]+$/, '');
          if (dir !== this.fileTree.currentDir) this.fileTree.loadDirectory(dir);
        }
      } catch (e) {
        console.error('打开外部文件失败:', e);
        alert(I18N.t('err.openFile') + ': ' + e.message);
      }
    });
  }

  // ===== 内容变化 / 自动保存 =====
  onContentChanged() {
    this.showingWelcome = false;
    this.markModified();
    this.updateOutlineIfVisible();
    this.scheduleAutoSave();
  }

  scheduleAutoSave() {
    if (this.autoSaveTimer) clearTimeout(this.autoSaveTimer);
    this.autoSaveTimer = setTimeout(() => {
      if (this.currentFilePath) this.save(true);
    }, 1500);
  }

  // ===== 文件操作 =====
  async openFileDialog() {
    try {
      const result = await window.electronAPI.openFileDialog();
      if (!result) return;
      this.openFile(result.path, result.content, result.path.split(/[/\\]/).pop());
      if (this.fileTree && this.fileTree.currentDir) {
        this.fileTree.loadDirectory(this.fileTree.currentDir);
      }
    } catch (e) {
      console.error('打开文件对话框失败:', e);
      alert(I18N.t('err.openFile') + ': ' + e.message);
    }
  }

  openFile(path, content, name) {
    this.showingWelcome = false;
    this.currentFilePath = path;
    this.currentFileName = name;
    if (!this.ready) { this.welcome = content; }
    else { this.vditor.setValue(content || '', true); setTimeout(() => { try { this.vditor.focus(); } catch (e) {} }, 100); }
    this.markSaved();
    document.getElementById('doc-title').textContent = name;
    document.title = name + ' - ' + this.appName;
    this.updateOutlineIfVisible();
  }

  closeFile() {
    this.currentFilePath = null;
    this.currentFileName = I18N.t('untitled');
    document.getElementById('doc-title').textContent = this.currentFileName;
    document.title = this.appName;
  }

  newFile() {
    this.showingWelcome = false;
    this.currentFilePath = null;
    this.currentFileName = I18N.t('untitled');
    if (this.ready) this.vditor.setValue('', true);
    else this.welcome = '';
    if (this.ready) this.vditor.focus();
    document.getElementById('doc-title').textContent = this.currentFileName;
    document.title = this.currentFileName + ' - ' + this.appName;
    this.markSaved();
  }

  async save(silent) {
    if (!this.ready) return;
    if (!this.currentFilePath) {
      if (silent) return; // 自动保存时未命名则跳过
      return this.saveAs();
    }
    try {
      await window.electronAPI.saveFile(this.currentFilePath, this.vditor.getValue());
      this.markSaved();
    } catch (e) {
      console.error('保存失败:', e);
      if (!silent) alert(I18N.t('err.save') + ': ' + e.message);
    }
  }

  async saveAs() {
    const content = this.ready ? this.vditor.getValue() : this.welcome;
    const path = await window.electronAPI.saveFileAs(content);
    if (path) {
      this.currentFilePath = path;
      this.currentFileName = path.split(/[/\\]/).pop();
      document.getElementById('doc-title').textContent = this.currentFileName;
      document.title = this.currentFileName + ' - ' + this.appName;
      this.markSaved();
    }
  }

  markSaved() { this.updateSaveStatus('saved'); }
  markModified() { this.updateSaveStatus('modified'); }

  updateSaveStatus(status) {
    const el = document.getElementById('save-status');
    if (!el) return;
    if (status === 'saved') { el.textContent = I18N.t('status.saved'); el.className = 'save-status saved'; }
    else if (status === 'modified') { el.textContent = I18N.t('status.modified'); el.className = 'save-status modified'; }
  }

  showStatus(msg) {
    const el = document.getElementById('save-status');
    if (!el) return;
    el.textContent = msg;
    el.className = 'save-status saved';
    setTimeout(() => this.updateSaveStatus(this.currentFilePath ? 'saved' : 'modified'), 2500);
  }

  // ===== 主题 =====
  setTheme(theme) {
    if (!this.themes.includes(theme)) return;
    this.currentTheme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    this.themes.forEach(t => {
      const link = document.getElementById('theme-' + t);
      if (link) link.disabled = (t !== theme);
    });
    document.getElementById('theme-select').value = theme;

    if (this.ready && this.vditor) {
      const isDark = (theme === 'dark');
      const contentTheme = isDark ? 'dark' : 'light';
      const codeTheme = isDark ? 'github-dark' : 'github';
      // theme: 编辑器外壳；contentTheme: 内容/大纲；codeTheme: 代码高亮
      this.vditor.setTheme(isDark ? 'dark' : 'classic', contentTheme, codeTheme,
        this.cdn + '/dist/css/content-theme');
    }
  }

  // ===== 语言切换 =====
  changeLocale(locale) {
    if (!I18N.locales[locale] || locale === I18N.current) return;
    // 保留当前正文，切换内核语言需要重建 Vditor 实例
    const content = this.ready ? this.vditor.getValue() : this.welcome;
    I18N.setLocale(locale);
    const langSel = document.getElementById('lang-select');
    if (langSel) langSel.value = locale;
    // 未命名且内容仍是旧语言的欢迎页时，欢迎页跟随语言；用户真实内容不动
    const next = this.showingWelcome ? I18N.t('welcome') : content;
    this.rebuildEditor(next);
    if (this.fileTree) this.fileTree.refreshLabels();
    this.updateDocTitle();
  }

  rebuildEditor(content) {
    const keepTheme = this.currentTheme;
    try { if (this.vditor) this.vditor.destroy(); } catch (e) {}
    this.vditor = null;
    this.ready = false;
    // destroy 可能移除挂载节点，这里确保容器存在
    const mount = document.getElementById('vditor')
      || (() => { const d = document.createElement('div'); d.id = 'vditor'; document.getElementById('editor-container').appendChild(d); return d; })();
    mount.innerHTML = '';
    this.welcome = content || I18N.t('welcome');
    this.createEditor();
    // createEditor 的 after 回调会写入 welcome 并恢复主题
    this.currentTheme = keepTheme;
    setTimeout(() => { if (this.ready) this.setTheme(keepTheme); }, 200);
  }

  updateDocTitle() {
    const name = this.currentFileName || I18N.t('untitled');
    document.getElementById('doc-title').textContent = name;
    document.title = this.currentFilePath || this.currentFileName !== I18N.t('untitled')
      ? name + ' - ' + this.appName : this.appName;
  }

  // ===== 专注模式 =====
  toggleFocusMode() {
    this.focusMode = !this.focusMode;
    document.body.classList.toggle('focus-mode', this.focusMode);
    const btn = document.getElementById('btn-focus-mode');
    if (btn) btn.classList.toggle('active', this.focusMode);
    if (this.focusMode) {
      this.sidebarSetCollapsed(true);
      this.refreshFocusHighlight();
    } else {
      const root = this.editorRoot();
      if (root) Array.from(root.children).forEach(c => c.classList.remove('md-focus-current'));
    }
  }

  sidebarSetCollapsed(collapsed) {
    const sb = document.getElementById('sidebar');
    if (sb) sb.classList.toggle('collapsed', collapsed);
  }

  bindFocusHighlight() {
    document.addEventListener('selectionchange', () => {
      if (this.focusMode) this.refreshFocusHighlight();
      if (this.typewriterMode) this.centerCaret();
    });
  }

  refreshFocusHighlight() {
    const root = this.editorRoot();
    if (!root) return;
    const sel = window.getSelection();
    let node = sel && sel.anchorNode;
    let current = null;
    while (node && node !== root) {
      if (node.parentNode === root) { current = node; break; }
      node = node.parentNode;
    }
    Array.from(root.children).forEach(c => c.classList.toggle('md-focus-current', c === current));
  }

  // ===== 打字机模式 =====
  toggleTypewriterMode() {
    this.typewriterMode = !this.typewriterMode;
    document.body.classList.toggle('typewriter-mode', this.typewriterMode);
    const btn = document.getElementById('btn-typewriter');
    if (btn) btn.classList.toggle('active', this.typewriterMode);
    if (this.typewriterMode) this.centerCaret();
  }

  centerCaret() {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return;
    const rect = sel.getRangeAt(0).getBoundingClientRect();
    const scroller = document.querySelector('.vditor-reset')
      ? document.querySelector('.vditor-reset').closest('.editor-container')
      || document.querySelector('.editor-container')
      : document.querySelector('.editor-container');
    if (!scroller || rect.top === 0 && rect.bottom === 0) return;
    const center = scroller.getBoundingClientRect().top + scroller.clientHeight / 2;
    const delta = rect.top - center;
    if (Math.abs(delta) > 6) scroller.scrollBy({ top: delta, behavior: 'smooth' });
  }

  // ===== 大纲 =====
  toggleOutline() {
    // 通过 Vditor 工具栏 outline 按钮触发
    const btn = document.querySelector('.vditor-toolbar [data-type="outline"]');
    if (btn) btn.click();
  }

  updateOutlineIfVisible() {
    const panel = document.querySelector('.vditor-outline');
    if (panel && panel.classList.contains('vditor-outline--show')) {
      // Vditor 在 input 时会自动刷新大纲，这里仅占位
    }
  }

  // ===== 导出 =====
  renderExportHTML() {
    // 用 Vditor.preview 静态方法把当前 markdown 渲染成干净 HTML
    return new Promise((resolve) => {
      const md = this.vditor.getValue();
      const holder = document.createElement('div');
      holder.style.cssText = 'position:absolute;left:-99999px;top:0;width:820px;';
      document.body.appendChild(holder);
      const isDark = this.currentTheme === 'dark';
      try {
        Vditor.preview(holder, md, {
          mode: isDark ? 'dark' : 'light',
          cdn: this.cdn,
          lang: 'zh_CN',
          theme: { current: isDark ? 'dark' : 'light', path: this.cdn + '/dist/css/content-theme' },
          hljs: { style: isDark ? 'github-dark' : 'github' },
          markdown: { toc: false, footnotes: true, autoSpace: true },
          math: { engine: 'KaTeX' },
          after: () => {
            // Vditor.preview 的 after 早于 KaTeX / hljs 完成，轮询等待渲染结果再取 HTML
            const t0 = Date.now();
            const needMath = /\$\$|katex/i.test(md);
            const finish = () => {
              const html = holder.innerHTML;
              document.body.removeChild(holder);
              resolve(html);
            };
            const poll = () => {
              const mathOk = !needMath || holder.querySelector('.katex');
              const codeOk = !holder.querySelector('pre code') || holder.querySelector('.hljs-tag, .hljs-keyword, .hljs-string, .hljs-title, .hljs-built_in, .hljs-comment, .hljs-number, .hljs-literal');
              if ((mathOk && codeOk) || Date.now() - t0 > 6000) return finish();
              setTimeout(poll, 150);
            };
            poll();
          },
        });
      } catch (e) {
        // 兜底：直接用编辑器内 HTML
        const html = holder.innerHTML || (this.vditor && this.vditor.getHTML()) || md;
        if (holder.parentNode) document.body.removeChild(holder);
        resolve(html);
      }
    });
  }

  // 导出 HTML：`@@pagebreak` 独占一行时在 PDF/打印中真正分页
  async buildFullExportHTML() {
    let body = await this.renderExportHTML();
    body = body.replace(/<p>\s*@@pagebreak\s*<\/p>/gi, '<div class="smd-pagebreak"></div>');
    body = body.replace(/^\s*@@pagebreak\s*$/gm, '<div class="smd-pagebreak"></div>');
    const isDark = this.currentTheme === 'dark';
    const bg = isDark ? '#1e1e1e' : '#ffffff';
    const fg = isDark ? '#d4d4d4' : '#1f2328';
    // 内联 KaTeX / highlight.js / 内容主题样式，让导出文件自包含且公式、代码配色正确
    let extCss = '';
    try {
      const st = await window.electronAPI.getExportStyles({ dark: isDark });
      if (st && st.success) extCss = st.css;
    } catch (e) { console.warn('导出样式读取失败，将仅使用基础样式:', e.message); }
    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${this.escapeHTML(this.currentFileName)}</title>
<style>
${extCss}
@page { margin: 18mm 16mm; }
body { max-width: 820px; margin: 40px auto; padding: 0 24px;
  font-family: -apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 16px; line-height: 1.8; background: ${bg}; color: ${fg}; }
img { max-width: 100%; border-radius: 8px; }
pre { padding: 16px 20px; border-radius: 8px; overflow-x: auto; background: ${isDark ? '#282c34' : '#f6f8fa'}; }
table { border-collapse: collapse; width: 100%; }
th, td { border: 1px solid ${isDark ? '#333' : '#d0d7de'}; padding: 6px 12px; }
blockquote { border-left: 3px solid ${isDark ? '#555' : '#d0d7de'}; padding-left: 16px; color: ${isDark ? '#aaa' : '#57606a'}; }
.smd-pagebreak { page-break-after: always; break-after: page; border-top: 1px dashed #bbb; margin: 32px 0; position: relative; }
@media print { body { margin: 0 auto; max-width: none; padding: 0 24px; } .smd-pagebreak { border: none; } }
</style>
</head>
<body>
<div class="vditor-reset">
${body}
</div>
</body>
</html>`;
  }

  escapeHTML(text) {
    const d = document.createElement('div');
    d.textContent = text || '';
    return d.innerHTML;
  }

  async exportHTML() {
    if (!this.ready) return;
    const html = await this.buildFullExportHTML();
    const name = this.currentFileName.replace(/\.mdx?$/i, '') + '.html';
    const path = await window.electronAPI.exportHTML(html, name);
    if (path) this.showStatus(I18N.t('status.exported') + ': ' + path.split(/[/\\]/).pop());
  }

  async exportPDF() {
    if (!this.ready) return;
    this.showStatus(I18N.t('status.generatingPdf'));
    const html = await this.buildFullExportHTML();
    const name = this.currentFileName.replace(/\.mdx?$/i, '') + '.pdf';
    const path = await window.electronAPI.exportPDF(html, name);
    if (path) this.showStatus(I18N.t('status.exported') + ': ' + path.split(/[/\\]/).pop());
  }

  async exportWord() {
    if (!this.ready) return;
    const html = await this.buildFullExportHTML();
    const name = this.currentFileName.replace(/\.mdx?$/i, '') + '.doc';
    const path = await window.electronAPI.exportWord(html, name);
    if (path) this.showStatus(I18N.t('status.exported') + ': ' + path.split(/[/\\]/).pop());
  }
}

window.app = null;
window.addEventListener('DOMContentLoaded', () => {
  I18N.init();
  window.app = new App();
  // 初始化文件树（依赖 app 的回调）
  window.app.fileTree = new FileTree(
    document.getElementById('file-tree'),
    document.getElementById('current-folder-name'),
    {
      onOpenFile: (path, content, name) => window.app.openFile(path, content, name),
      onCloseFile: () => window.app.closeFile(),
    }
  );
});
