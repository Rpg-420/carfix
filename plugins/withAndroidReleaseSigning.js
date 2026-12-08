const fs = require('fs');
const path = require('path');
const { withAppBuildGradle } = require('expo/config-plugins');

function readProperties(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const values = {};
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('!')) continue;
    const index = trimmed.indexOf('=');
    if (index === -1) continue;
    values[trimmed.slice(0, index).trim()] = trimmed.slice(index + 1).trim();
  }
  return values;
}

function groovyString(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

/**
 * Adds a real release signing config when credentials are available.
 *
 * Credentials are read from (in order):
 *   1. KHODROYAR_RELEASE_* environment variables
 *   2. .secrets/keystore.properties (or KHODROYAR_KEYSTORE_PROPERTIES)
 *
 * The generated android/ directory is ignored by git, so secrets never enter
 * the repository. Without credentials the plugin leaves Expo's default config
 * untouched and prints a warning.
 */
module.exports = function withAndroidReleaseSigning(config) {
  return withAppBuildGradle(config, (gradleConfig) => {
    const propertiesPath = process.env.KHODROYAR_KEYSTORE_PROPERTIES
      || path.join(process.cwd(), '.secrets', 'keystore.properties');
    const fileValues = readProperties(propertiesPath);

    const storeFileValue = process.env.KHODROYAR_RELEASE_STORE_FILE || fileValues.storeFile;
    const storePassword = process.env.KHODROYAR_RELEASE_STORE_PASSWORD || fileValues.storePassword;
    const keyAlias = process.env.KHODROYAR_RELEASE_KEY_ALIAS || fileValues.keyAlias;
    const keyPassword = process.env.KHODROYAR_RELEASE_KEY_PASSWORD || fileValues.keyPassword;

    if (!storeFileValue || !storePassword || !keyAlias || !keyPassword) {
      console.warn('[khodroyar] Release signing credentials not found; release build will use the debug signature.');
      return gradleConfig;
    }

    const storeFile = path.isAbsolute(storeFileValue)
      ? storeFileValue
      : path.resolve(process.cwd(), storeFileValue);
    const normalizedStoreFile = storeFile.replace(/\\/g, '/');

    let contents = gradleConfig.modResults.contents;
    const marker = '// khodroyar-release-signing';
    const releaseConfig = `${marker}
        release {
            storeFile file('${groovyString(normalizedStoreFile)}')
            storePassword '${groovyString(storePassword)}'
            keyAlias '${groovyString(keyAlias)}'
            keyPassword '${groovyString(keyPassword)}'
        }`;

    if (contents.includes(marker)) {
      contents = contents.replace(
        /\/\/ khodroyar-release-signing\s*release\s*\{[\s\S]*?\n\s*\}/,
        releaseConfig,
      );
    } else {
      contents = contents.replace(
        /(signingConfigs\s*\{\s*debug\s*\{[\s\S]*?\n\s*\})/,
        `$1\n        ${releaseConfig}`,
      );
    }

    contents = contents.replace(
      /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
      '$1signingConfig signingConfigs.release',
    );

    gradleConfig.modResults.contents = contents;
    return gradleConfig;
  });
};
