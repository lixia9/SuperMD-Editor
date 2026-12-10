/**
 * afterPack 钩子：对打包出的 .app 做一次完整的 ad-hoc 重签名。
 *
 * 背景：没有 Apple Developer ID 证书时，electron-builder 会跳过签名，
 * 产物只带 Electron 自带的 linker-signed ad-hoc 签名（Sealed Resources=none），
 * `codesign --verify` 报 "code has no resources but signature indicates they must be present"，
 * macOS（尤其 15/26）双击时会判定「应用已损坏，无法打开」。
 *
 * 这里用本机 ad-hoc 签名（`-s -`）把 bundle 资源真正封存进去，消除「已损坏」提示，
 * 无需开发者账号。注意：ad-hoc 签名不等于公证，用户首次从浏览器下载打开仍可能
 * 需要右键「打开」或执行 xattr 清除隔离属性。
 */
const { execFileSync } = require('child_process');
const path = require('path');

exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'darwin') return;

  const appName = context.packager.appInfo.productFilename;
  const appPath = path.join(context.appOutDir, `${appName}.app`);
  const entitlements = path.join(__dirname, 'entitlements.mac.plist');

  console.log(`  • afterPack: ad-hoc 重签名 ${appPath}`);

  // 先签内部二进制（helper / framework），再 --deep 签整个 bundle，
  // 避免嵌套代码签名顺序导致的 "resource envelope is obsolete"
  const inner = [
    path.join(appPath, 'Contents/Frameworks'),
    path.join(appPath, 'Contents/MacOS'),
  ];
  for (const target of inner) {
    try {
      execFileSync('codesign', ['--force', '--sign', '-', '--timestamp=none', target], { stdio: 'pipe' });
    } catch (e) {
      // 单个内部目标失败不致命，最终以 bundle 校验为准
      console.log(`  • afterPack: 内部签名跳过 (${path.basename(target)})`);
    }
  }

  execFileSync('codesign', [
    '--force',
    '--deep',
    '--sign', '-',
    '--timestamp=none',
    '--entitlements', entitlements,
    appPath,
  ], { stdio: 'inherit' });

  // 校验：失败就立刻报错，不要产出一个打不开的包
  execFileSync('codesign', ['--verify', '--deep', '--strict', '--verbose=2', appPath], { stdio: 'inherit' });
  console.log('  • afterPack: 签名校验通过');
};
