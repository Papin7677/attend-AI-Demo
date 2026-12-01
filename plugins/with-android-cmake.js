// Points the Android native build at a newer CMake from the Android SDK.
//
// Why: the default CMake 3.22.1 ships ninja 1.10, which fails on Windows with
// "Filename longer than 260 characters" while building react-native-reanimated and
// gesture-handler. CMake 3.31+ ships ninja 1.12, which supports long paths (Windows
// long paths must also be enabled).
//
// Writes cmake.dir to android/local.properties during prebuild, but only if that
// CMake version is installed, so machines without it keep the default.
const fs = require('node:fs');
const path = require('node:path');
const { withDangerousMod } = require('expo/config-plugins');

function sdkDir() {
  return (
    process.env.ANDROID_HOME ||
    process.env.ANDROID_SDK_ROOT ||
    (process.env.LOCALAPPDATA && path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk'))
  );
}

module.exports = function withAndroidCmake(config, { version = '3.31.6' } = {}) {
  return withDangerousMod(config, [
    'android',
    (cfg) => {
      const sdk = sdkDir();
      const cmakeDir = sdk && path.join(sdk, 'cmake', version);
      if (!cmakeDir || !fs.existsSync(cmakeDir)) {
        console.warn(`[with-android-cmake] CMake ${version} not found in the Android SDK; using the default.`);
        return cfg;
      }
      const file = path.join(cfg.modRequest.platformProjectRoot, 'local.properties');
      const existing = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
      const lines = existing.split(/\r?\n/).filter((l) => l && !l.startsWith('cmake.dir='));
      lines.push(`cmake.dir=${cmakeDir.replace(/\\/g, '/')}`);
      fs.writeFileSync(file, lines.join('\n') + '\n');
      return cfg;
    },
  ]);
};
