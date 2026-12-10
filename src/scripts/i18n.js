/**
 * 轻量国际化：中文 / English
 * - 界面文案集中在此，通过 data-i18n / data-i18n-title 自动套用
 * - 语言选择持久化到 localStorage，并同步给主进程重建原生菜单
 * - Vditor 内核语言在切换时通过重建编辑器实例生效
 */
const I18N = {
  storageKey: 'supermd.locale',
  current: 'zh_CN',
  fallback: 'zh_CN',

  locales: {
    zh_CN: {
      label: '简体中文',
      vditorLang: 'zh_CN',
      // 侧边栏
      'sidebar.title': '文件',
      'sidebar.empty': '点击文件夹按钮打开目录',
      'sidebar.openFile': '打开文件',
      'sidebar.newFile': '新建文件',
      'sidebar.openFolder': '打开文件夹',
      'sidebar.noFolder': '未打开文件夹',
      'sidebar.readDirFail': '读取目录失败',
      'sidebar.loadFail': '加载失败',
      'sidebar.emptyFolder': '此文件夹为空',
      'sidebar.readFail': '读取文件失败',
      'sidebar.openFail': '打开文件失败',
      'sidebar.openFolderFail': '打开文件夹失败',
      'sidebar.promptNewFile': '新建文件',
      'sidebar.promptDefault': '文件名.md',
      'sidebar.rename': '重命名',
      'sidebar.delete': '删除',
      'sidebar.renamePrompt': '重命名',
      'sidebar.deleteConfirm': '确定删除',
      // 顶栏
      'theme.light': '亮色',
      'theme.dark': '暗色',
      'theme.sepia': '护眼',
      'theme.github': 'GitHub',
      'top.focusMode': '专注模式',
      'top.typewriter': '打字机模式',
      'top.exportHTML': '导出 HTML',
      'top.exportPDF': '导出 PDF（@@pagebreak 分页）',
      'top.exportWord': '导出 Word (.doc)',
      'top.language': '语言',
      // 状态
      'status.saved': '已保存',
      'status.modified': '编辑中…',
      'status.exported': '已导出',
      'status.generatingPdf': '正在生成 PDF…',
      'status.noImageDir': '无法定位图片保存目录',
      'status.imageSaveFail': '图片保存失败',
      'status.mdOnly': '「{feature}」仅支持 Markdown 文档，当前是代码/文本文件',
      'menu.outline': '大纲',
      'app.initFail': '应用初始化失败',
      'editor.placeholder': '开始写作…',
      'prompt.cancel': '取消',
      'prompt.ok': '确定',
      'editor.untitledTitle': 'SuperMD Editor',
      'untitled': '未命名.md',
      // 错误
      'err.vditorMissing': 'Vditor 未能加载，请确认 node_modules/vditor 已安装',
      'err.openFile': '打开文件失败',
      'err.save': '保存失败',
      // 欢迎文档
      welcome: [
        '# 欢迎使用 SuperMD Editor',
        '',
        '一款**所见即所得**的 Markdown 编辑器：写的是纯文本，看到的就是排版结果。基于 Electron + Vditor 即时渲染内核。',
        '',
        '## 直接开始写',
        '',
        '把光标放到任意一行，就能看到 Markdown 语法标记；离开后自动渲染成排版结果 —— 全程不用切换模式。',
        '',
        '- 试着选中这段文字，按 `Cmd + B` 加粗',
        '- 输入 `#` 空格变标题，`-` 空格变列表，`>` 空格变引用',
        '- 顶栏工具按钮、`编辑模式` 下拉可在 **即时渲染 / 所见即所得 / 分屏** 之间切换',
        '',
        '## 代码块',
        '',
        '```javascript',
        'function hello(name) {',
        '  console.log(`Hello, ${name}!`);',
        '}',
        'hello("Markdown");',
        '```',
        '',
        '## 数学公式',
        '',
        '行内公式 $E = mc^2$，块级公式：',
        '',
        '$$',
        '\\int_{a}^{b} f(x)\\,dx = F(b) - F(a)',
        '$$',
        '',
        '## 表格',
        '',
        '| 功能 | 快捷键 | 说明 |',
        '| --- | --- | --- |',
        '| 保存 | Cmd + S | 自动保存到当前文件 |',
        '| 专注模式 | Cmd + Shift + F | 仅高亮当前段落 |',
        '| 打字机模式 | Cmd + Shift + T | 当前行始终居中 |',
        '',
        '> 粘贴或拖入图片会自动存到当前文档目录下的 `assets/` 文件夹。',
      ].join('\n'),
    },

    en_US: {
      label: 'English',
      vditorLang: 'en_US',
      'sidebar.title': 'Files',
      'sidebar.empty': 'Click the folder button to open a directory',
      'sidebar.openFile': 'Open File',
      'sidebar.newFile': 'New File',
      'sidebar.openFolder': 'Open Folder',
      'sidebar.noFolder': 'No folder open',
      'sidebar.readDirFail': 'Failed to read directory',
      'sidebar.loadFail': 'Failed to load',
      'sidebar.emptyFolder': 'This folder is empty',
      'sidebar.readFail': 'Failed to read file',
      'sidebar.openFail': 'Failed to open file',
      'sidebar.openFolderFail': 'Failed to open folder',
      'sidebar.promptNewFile': 'New file',
      'sidebar.promptDefault': 'untitled.md',
      'sidebar.rename': 'Rename',
      'sidebar.delete': 'Delete',
      'sidebar.renamePrompt': 'Rename',
      'sidebar.deleteConfirm': 'Delete',
      'theme.light': 'Light',
      'theme.dark': 'Dark',
      'theme.sepia': 'Sepia',
      'theme.github': 'GitHub',
      'top.focusMode': 'Focus Mode',
      'top.typewriter': 'Typewriter Mode',
      'top.exportHTML': 'Export HTML',
      'top.exportPDF': 'Export PDF (@@pagebreak)',
      'top.exportWord': 'Export Word (.doc)',
      'top.language': 'Language',
      'status.saved': 'Saved',
      'status.modified': 'Editing…',
      'status.exported': 'Exported',
      'status.generatingPdf': 'Generating PDF…',
      'status.noImageDir': 'Cannot locate the image folder',
      'status.imageSaveFail': 'Failed to save image',
      'status.mdOnly': '"{feature}" works with Markdown documents only; this is a code/text file',
      'menu.outline': 'Outline',
      'app.initFail': 'App initialization failed',
      'editor.placeholder': 'Start writing…',
      'prompt.cancel': 'Cancel',
      'prompt.ok': 'OK',
      'editor.untitledTitle': 'SuperMD Editor',
      'untitled': 'untitled.md',
      'err.vditorMissing': 'Vditor failed to load. Please make sure node_modules/vditor is installed',
      'err.openFile': 'Failed to open file',
      'err.save': 'Failed to save',
      welcome: [
        '# Welcome to SuperMD Editor',
        '',
        'A **WYSIWYG** Markdown editor: you write plain text and see formatted output. Built on Electron + the Vditor Instant Rendering engine.',
        '',
        '## Start writing',
        '',
        'Place the caret on any line and its Markdown syntax appears; move away and it renders instantly — no mode switching needed.',
        '',
        '- Select some text and press `Cmd + B` to bold it',
        '- Type `#` + space for a heading, `-` for a list, `>` for a quote',
        '- Use the toolbar and the `edit-mode` dropdown to switch between **Instant / WYSIWYG / Split**',
        '',
        '## Code block',
        '',
        '```javascript',
        'function hello(name) {',
        '  console.log(`Hello, ${name}!`);',
        '}',
        'hello("Markdown");',
        '```',
        '',
        '## Math',
        '',
        'Inline $E = mc^2$, and block:',
        '',
        '$$',
        '\\int_{a}^{b} f(x)\\,dx = F(b) - F(a)',
        '$$',
        '',
        '## Table',
        '',
        '| Feature | Shortcut | Notes |',
        '| --- | --- | --- |',
        '| Save | Cmd + S | Saves to the current file |',
        '| Focus mode | Cmd + Shift + F | Highlight the current block only |',
        '| Typewriter mode | Cmd + Shift + T | Keep the current line centered |',
        '',
        '> Pasted or dropped images are saved into the `assets/` folder next to the document.',
      ].join('\n'),
    },
  },

  t(key, vars) {
    const dict = this.locales[this.current] || this.locales[this.fallback];
    let s = dict[key];
    if (s === undefined) s = this.locales[this.fallback][key];
    if (s === undefined) return key;
    if (vars) Object.keys(vars).forEach(k => { s = s.replace('{' + k + '}', vars[k]); });
    return s;
  },

  detect() {
    try {
      const saved = localStorage.getItem(this.storageKey);
      if (saved && this.locales[saved]) return saved;
    } catch (e) {}
    const nav = (navigator.language || 'zh').toLowerCase();
    return nav.startsWith('zh') ? 'zh_CN' : 'en_US';
  },

  // 套用静态文案：data-i18n 改文本，data-i18n-title 改 title 提示
  applyStatic() {
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const k = el.getAttribute('data-i18n');
      const v = this.t(k);
      if (v !== k) el.textContent = v;
    });
    document.querySelectorAll('[data-i18n-title]').forEach(el => {
      const k = el.getAttribute('data-i18n-title');
      const v = this.t(k);
      if (v !== k) el.setAttribute('title', v);
    });
  },

  setLocale(locale, { notify = true } = {}) {
    if (!this.locales[locale]) return false;
    this.current = locale;
    try { localStorage.setItem(this.storageKey, locale); } catch (e) {}
    document.documentElement.setAttribute('lang', locale === 'zh_CN' ? 'zh-CN' : 'en');
    this.applyStatic();
    if (notify && window.electronAPI && window.electronAPI.setLocale) {
      window.electronAPI.setLocale(locale);
    }
    return true;
  },

  init() {
    this.setLocale(this.detect(), { notify: false });
  },
};

window.I18N = I18N;
