const { execFileSync } = require('node:child_process');
const { readdirSync } = require('node:fs');
const { extname, join } = require('node:path');

function signEmbeddedCode(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const entryPath = join(directory, entry.name);
    const extension = extname(entry.name);
    if (entry.isDirectory()) {
      // Sign nested code before the bundle that contains it.
      signEmbeddedCode(entryPath);
      if (extension === '.app' || extension === '.framework') {
        execFileSync('codesign', ['--force', '--sign', '-', entryPath], { stdio: 'inherit' });
      }
    } else if (entry.isFile() && (
      extension === '.dylib' || extension === '.node' || entry.name === 'chrome_crashpad_handler'
    )) {
      execFileSync('codesign', ['--force', '--sign', '-', entryPath], { stdio: 'inherit' });
    }
  }
}

module.exports = function signMac({ appOutDir, electronPlatformName, packager }) {
  if (electronPlatformName !== 'darwin') return;

  const appPath = join(appOutDir, `${packager.appInfo.productFilename}.app`);
  signEmbeddedCode(join(appPath, 'Contents'));
  execFileSync('codesign', ['--force', '--sign', '-', appPath], { stdio: 'inherit' });
  execFileSync('codesign', ['--verify', '--deep', '--strict', appPath], { stdio: 'inherit' });
};
