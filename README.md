# SuperMD Editor

> 所见即所得的 Markdown 编辑器 · A WYSIWYG Markdown editor

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows-lightgrey)

---

## 中文

**SuperMD Editor** 是一款本地运行、开箱即用的所见即所得 Markdown 编辑器，基于 **Electron + [Vditor](https://github.com/Vanessa219/vditor) IR（即时渲染）内核**，代码类文件由 [CodeMirror](https://codemirror.net/5/) 负责无损编辑与语法高亮。

**光标停在哪个块，就只显示那个块的 Markdown 语法标记；光标离开，立刻渲染成排版结果。** 写的是纯文本，看到的就是最终效果 —— 没有左右分屏的割裂感，也不需要切换到「源码模式」才能改内容。

公式、代码高亮、图表引擎全部打包在本机，**断网也能正常使用**。

### ✨ 功能特性

**编辑内核**

| 能力 | 说明 |
| --- | --- |
| 即时渲染（IR） | 光标处显示语法标记、离开即渲染，全程无需切换模式 |
| 所见即所得 / 分屏 | 工具栏一键切换三种编辑模式 |
| 标题 / 粗斜体 / 删除线 / 行内代码 / 引用 / 列表 / 任务列表 / 表格 / 分割线 | 工具栏 + 快捷键全覆盖 |
| 代码块高亮 | highlight.js，支持各主流语言 |
| 数学公式 | KaTeX，行内 `$...$` 与块级 `$$...$$` |
| 图表 | Mermaid / Graphviz / ECharts，围栏代码块直接写 |
| 大纲目录 | 按标题层级自动生成、可跳转 |

**文件与图片**

- 侧边栏文件树：新建文件 / 打开文件 / 打开文件夹，支持右键重命名、删除
- 图片三种入口：粘贴、拖拽、工具栏选本地文件——自动存入当前文档同级 `assets/` 目录，并插入相对路径，**不上传任何服务器**
- 自动保存：编辑后 1.5 秒静默落盘（已命名文档）
- **系统双击打开**：已注册 `md` / `markdown` / `mdx` / `txt` 文档类型，右键 .md → 打开方式 可选中本应用并设为默认；应用已运行时再双击其他文件会直接在当前窗口打开
- **不止 Markdown**：还能打开 HTML/CSS/JS/TS/JSX/Vue/JSON/YAML/TOML/INI/XML/SVG/CSV、Python/Java/Kotlin/Go/Rust/C/C++/C#/Swift/Ruby/PHP/Lua/Shell/SQL、Dockerfile、Makefile 无扩展名文件等 **70+ 种文本文件**，用 CodeMirror 提供行号、当前行高亮、括号匹配与自动补全、按语言语法高亮
- **代码文件严格无损**：非 Markdown 文件走独立的代码视图，读取—编辑—保存逐字节往返（实测 16 类文件全部 `lossless: true`，含撤销还原）；不会被 Markdown 解析器改写格式
- 专注模式、打字机模式、大纲、导出等在代码文件下会给出明确提示而非静默失效

**导出**

| 格式 | 说明 |
| --- | --- |
| HTML | 自带排版样式的独立网页文件 |
| PDF | 支持 `@@pagebreak` 物理分页、A4 页边距 |
| Word (.doc) | 可被 Word / WPS 直接打开继续编辑 |

导出 HTML 会保留代码高亮、公式与表格样式。

**界面与效率**

- 四套主题：亮色 / 暗色 / 护眼 / GitHub
- 专注模式：仅高亮当前段落，其余淡出
- 打字机模式：当前行始终居中
- 全屏编辑、表情面板
- **中英双语界面**：顶栏语言下拉或「视图 → 语言」随时切换，菜单、工具栏提示、状态栏、文件树、弹窗、欢迎文档全部跟随；选择会记住，下次打开自动沿用。用户已写的内容不会被改写

### ⌨️ 快捷键

| 操作 | macOS | Windows |
| --- | --- | --- |
| 保存 | `Cmd + S` | `Ctrl + S` |
| 另存为 | `Cmd + Shift + S` | `Ctrl + Shift + S` |
| 新建文件 | `Cmd + N` | `Ctrl + N` |
| 打开文件 | `Cmd + O` | `Ctrl + O` |
| 打开文件夹 | `Cmd + Shift + O` | `Ctrl + Shift + O` |
| 专注模式 | `Cmd + Shift + F` | `Ctrl + Shift + F` |
| 打字机模式 | `Cmd + Shift + T` | `Ctrl + Shift + T` |
| 大纲目录 | `Cmd + Shift + L` | `Ctrl + Shift + L` |
| 加粗 / 斜体 | `Cmd + B` / `Cmd + I` | `Ctrl + B` / `Ctrl + I` |

### 📖 用法示例

**分页导出 PDF**——在需要换页的位置单独一行写：

```markdown
第一页内容

@@pagebreak

第二页内容
```

**插入图表**——用围栏代码块：

````markdown
```mermaid
graph LR
  A[写 Markdown] --> B[即时渲染]
  B --> C[导出 PDF / Word]
```
````

**公式**：行内 $E = mc^2$，块级：

```markdown
$$
\int_{a}^{b} f(x)\,dx = F(b) - F(a)
$$
```

### 🚀 下载与安装

**点击文件名即可直接开始下载**，无需先进入 Releases 页面：

| 平台 | 点击下载 | 大小 | 说明 |
| --- | --- | --- | --- |
| macOS · Apple 芯片 | **[SuperMD.Editor-1.0.0-arm64.dmg](https://github.com/lixia9/SuperMD-Editor/releases/download/v1.0.0/SuperMD.Editor-1.0.0-arm64.dmg)** | 98 MB | M1/M2/M3/M4 机型，拖入「应用程序」即可 |
| macOS · Intel | **[SuperMD.Editor-1.0.0-intel.dmg](https://github.com/lixia9/SuperMD-Editor/releases/download/v1.0.0/SuperMD.Editor-1.0.0-intel.dmg)** | 103 MB | 2020 年及更早的 Intel 机型 |
| Windows x64 · 安装版（需管理员权限） | **[SuperMD.Editor-Setup-1.0.0.exe](https://github.com/lixia9/SuperMD-Editor/releases/download/v1.0.0/SuperMD.Editor-Setup-1.0.0.exe)** | 79 MB | 向导安装，可选目录、创建桌面快捷方式 |
| Windows x64 · 便携版 | **[SuperMD.Editor.1.0.0.exe](https://github.com/lixia9/SuperMD-Editor/releases/download/v1.0.0/SuperMD.Editor.1.0.0.exe)** | 79 MB | 双击即用，无需安装 |

历史版本见 **[Releases](https://github.com/lixia9/SuperMD-Editor/releases)** · 最新版直达 **[releases/latest](https://github.com/lixia9/SuperMD-Editor/releases/latest)**。

> 🇨🇳 **国内访问**：源码同步镜像在 Gitee —— https://gitee.com/lixia9/SuperMD-Editor
> （克隆更快：`git clone https://gitee.com/lixia9/SuperMD-Editor.git`）。
> 安装包统一托管在 GitHub Releases，两处链接均可下载。

> **首次打开被拦截？** 本应用未做代码签名证书与公证（采用完整 ad-hoc 签名）。
>
> - macOS 提示**「无法打开，因为它来自身份不明的开发者」**：右键点击应用图标 → **打开** → 再点**打开**；或在「系统设置 → 隐私与安全性」点「仍要打开」。
> - macOS 提示**「应用已损坏，无法打开」**：说明你装的是签名不完整的旧包（v1.0.0 早期构建）。请重新下载本版覆盖安装；若仍有残留隔离属性，执行：
>
>   ```bash
>   xattr -dr com.apple.quarantine "/Applications/SuperMD Editor.app"
>   ```
>
> Windows 上若 SmartScreen 提示「已保护你的电脑」，点「更多信息」→「仍要运行」。

**从源码运行**：

```bash
git clone https://github.com/lixia9/SuperMD-Editor.git
cd SuperMD-Editor
npm install
npm start
```

**自行打包**：

```bash
npm run build            # macOS dmg
npm run build -- --win   # Windows NSIS + portable
```

### 🗂 项目结构

```
SuperMD-Editor/
├── main.js              # Electron 主进程：窗口、IPC 文件操作、菜单、导出
├── preload.js           # 渲染层与主进程之间的 API 桥
├── package.json         # 依赖与 electron-builder 打包配置
├── build/               # 应用图标（icns / ico / png）
└── src/
    ├── index.html       # 界面骨架：侧边栏、顶栏、编辑器挂载点
    ├── scripts/
    │   ├── app.js       # 应用主逻辑：Vditor 配置、主题、导出、图片落地
    │   └── sidebar.js   # 文件树：目录加载、展开、新建、右键菜单
    └── styles/
        ├── main.css     # 外壳布局与纸面排版样式
        └── themes/      # 亮色 / 暗色 / 护眼 / GitHub
```

### ⚠️ 已知边界

- 本编辑器是**轻标记写作工具**，不是专业排版系统。需要严格交叉引用、学术出版规范，或反复拖拽调版的场景不适用。
- `@@pagebreak` 是本项目自定义写法，换到其他 Markdown 编辑器不会被识别（会显示为普通文本）。
- 采用完整 ad-hoc 签名，但未使用付费 Developer ID 证书、也未做苹果公证，因此首次启动需要手动放行一次（详见上方下载说明）。
- 所有功能均在本机完成，不收集、不上传任何数据。

### ☕ 请作者喝杯咖啡

如果 SuperMD Editor 帮到了你，欢迎扫码赞赏支持一下，你的鼓励是我继续维护下去的动力 🙌

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/sponsor/wechat-pay.jpg" width="200" alt="微信支付" /><br/>
      <b>微信支付</b>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/sponsor/alipay.jpg" width="200" alt="支付宝" /><br/>
      <b>支付宝</b>
    </td>
  </tr>
</table>

> 赞赏自愿，不影响软件的 MIT 许可与任何功能使用。

### 🙏 致谢

- [Vditor](https://github.com/Vanessa219/vditor) —— 即时渲染编辑内核
- 所见即所得 Markdown 编辑器这一形态的众多先行者
- [KaTeX](https://katex.org) / [highlight.js](https://highlightjs.org) / [Mermaid](https://mermaid.js.org) / [CodeMirror](https://codemirror.net/5/)

### 📄 许可

[MIT](./LICENSE) © 2026 李晓龙

---

## English

**SuperMD Editor** is a local, batteries-included WYSIWYG Markdown editor built on **Electron + the [Vditor](https://github.com/Vanessa219/vditor) Instant Rendering (IR) engine**, with [CodeMirror](https://codemirror.net/5/) handling lossless editing and syntax highlighting for code files.

**The block under your cursor shows its Markdown syntax; the moment the cursor leaves, it renders into formatted output.** You write plain text and see the final result — no split-pane context switching, no "source mode" needed to edit content.

Formulas, syntax highlighting and diagram engines are all bundled locally — **it works fully offline**.

### ✨ Features

**Editing engine**

- Instant Rendering (IR) — syntax at the caret, rendered everywhere else, no mode switching
- Three modes: Instant Rendering / WYSIWYG / Split preview
- Headings, bold, italic, strikethrough, inline code, blockquote, lists, task lists, tables, horizontal rule — via toolbar and shortcuts
- Code highlighting with highlight.js
- Math with KaTeX: inline `$...$` and block `$$...$$`
- Diagrams: Mermaid / Graphviz / ECharts in fenced code blocks
- Auto-generated outline from heading levels

**Files & images**

- Sidebar file tree: new file / open file / open folder, with right-click rename and delete
- Images via paste, drag-drop, or the toolbar file picker — saved into an `assets/` folder next to the document and inserted as a relative path. **Nothing is uploaded to any server.**
- Auto-save 1.5 s after editing (for named documents)
- **Open from the OS**: registers `md` / `markdown` / `mdx` / `txt` document types, so right-click → Open With works and can be set as default; opening another file while the app is running reuses the existing window
- **More than Markdown**: also opens 70+ text formats — HTML/CSS/JS/TS/JSX/Vue/JSON/YAML/TOML/INI/XML/SVG/CSV, Python/Java/Kotlin/Go/Rust/C/C++/C#/Swift/Ruby/PHP/Lua/Shell/SQL, and extension-less files such as Dockerfile and Makefile — with CodeMirror providing line numbers, active-line highlight, bracket matching and auto-close, and language-specific syntax colouring
- **Byte-exact for code files**: non-Markdown files use a dedicated code view, so read → edit → save round-trips byte-for-byte (verified `lossless: true` across 16 file types, including undo restore). The Markdown parser never rewrites your source
- Focus mode, typewriter mode, outline and export show an explicit notice in code files instead of silently doing nothing

**Export**

- HTML — standalone file with its own typography
- PDF — real page breaks via `@@pagebreak`, A4 margins
- Word (`.doc`) — opens directly in Word / WPS for further editing

**UI & productivity**

- Four themes: Light / Dark / Sepia / GitHub
- Focus mode (dim everything but the current block) and Typewriter mode (keep the current line centred)
- Full-screen editing and emoji panel
- **Bilingual UI (简体中文 / English)**: switch anytime from the toolbar language dropdown or View → Language. Menus, toolbar tooltips, status bar, file tree, dialogs and the welcome document all follow the choice, which is persisted across launches. Your written content is never rewritten

### ⌨️ Shortcuts

| Action | macOS | Windows |
| --- | --- | --- |
| Save | `Cmd + S` | `Ctrl + S` |
| Save as | `Cmd + Shift + S` | `Ctrl + Shift + S` |
| New file | `Cmd + N` | `Ctrl + N` |
| Open file | `Cmd + O` | `Ctrl + O` |
| Open folder | `Cmd + Shift + O` | `Ctrl + Shift + O` |
| Focus mode | `Cmd + Shift + F` | `Ctrl + Shift + F` |
| Typewriter mode | `Cmd + Shift + T` | `Ctrl + Shift + T` |
| Outline | `Cmd + Shift + L` | `Ctrl + Shift + L` |
| Bold / Italic | `Cmd + B` / `Cmd + I` | `Ctrl + B` / `Ctrl + I` |

### 🚀 Download & install

**Click a file name to start downloading directly** — no need to visit the Releases page first:

| Platform | Download | Size | Notes |
| --- | --- | --- | --- |
| macOS · Apple silicon | **[SuperMD.Editor-1.0.0-arm64.dmg](https://github.com/lixia9/SuperMD-Editor/releases/download/v1.0.0/SuperMD.Editor-1.0.0-arm64.dmg)** | 98 MB | For M1/M2/M3/M4 — drag into Applications |
| macOS · Intel | **[SuperMD.Editor-1.0.0-intel.dmg](https://github.com/lixia9/SuperMD-Editor/releases/download/v1.0.0/SuperMD.Editor-1.0.0-intel.dmg)** | 103 MB | For Intel Macs (2020 and earlier) |
| Windows x64 · installer (admin required) | **[SuperMD.Editor-Setup-1.0.0.exe](https://github.com/lixia9/SuperMD-Editor/releases/download/v1.0.0/SuperMD.Editor-Setup-1.0.0.exe)** | 79 MB | Step-by-step install, desktop shortcut |
| Windows x64 · portable | **[SuperMD.Editor.1.0.0.exe](https://github.com/lixia9/SuperMD-Editor/releases/download/v1.0.0/SuperMD.Editor.1.0.0.exe)** | 79 MB | Double-click and go, no install |

Older builds: **[Releases](https://github.com/lixia9/SuperMD-Editor/releases)** · newest: **[releases/latest](https://github.com/lixia9/SuperMD-Editor/releases/latest)**.

> 🇨🇳 **Mirror for faster access from China**: source is mirrored on Gitee —
> https://gitee.com/lixia9/SuperMD-Editor
> (`git clone https://gitee.com/lixia9/SuperMD-Editor.git`). Installers are hosted on GitHub Releases.

> **Blocked on first launch?** The app uses a full ad-hoc signature but is not purchased-signed or notarized.
>
> - macOS: **"cannot be opened because the developer cannot be verified"** — right-click the app → **Open** → **Open**, or click "Open Anyway" in System Settings → Privacy & Security.
> - macOS: **"app is damaged and can't be opened"** — that means you installed an early v1.0.0 build with an incomplete signature. Download this release again and overwrite the install; if a stale quarantine flag remains, run:
>
>   ```bash
>   xattr -dr com.apple.quarantine "/Applications/SuperMD Editor.app"
>   ```
>
> On Windows, click "More info" → "Run anyway" if SmartScreen warns.

**From source**:

```bash
git clone https://github.com/lixia9/SuperMD-Editor.git
cd SuperMD-Editor
npm install
npm start
```

**Package it yourself**:

```bash
npm run build            # macOS dmg
npm run build -- --win   # Windows NSIS + portable
```

### ⚠️ Known limitations

- This is a lightweight markup writing tool, not a professional typesetting system. Strict cross-referencing, academic publishing standards, and drag-to-adjust layout are out of scope.
- `@@pagebreak` is a project-specific convention; other Markdown editors will show it as plain text.
- The app carries a full ad-hoc signature but no paid Developer ID certificate and no Apple notarization, so the first launch needs a one-time manual approval (see the download notes above).
- Everything runs locally. No data is collected or uploaded.

### ☕ Buy me a coffee

If SuperMD Editor has been useful to you, a small tip via WeChat Pay or Alipay is warmly appreciated — it keeps me maintaining this project 🙌

<table>
  <tr>
    <td align="center" width="50%">
      <img src="docs/images/sponsor/wechat-pay.jpg" width="200" alt="WeChat Pay" /><br/>
      <b>WeChat Pay</b>
    </td>
    <td align="center" width="50%">
      <img src="docs/images/sponsor/alipay.jpg" width="200" alt="Alipay" /><br/>
      <b>Alipay</b>
    </td>
  </tr>
</table>

> Tipping is entirely optional and does not affect the MIT license or any functionality.

### 📄 License

[MIT](./LICENSE) © 2026 李晓龙 (Xiaolong Li)
