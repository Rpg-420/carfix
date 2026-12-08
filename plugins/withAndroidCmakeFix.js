const { withAppBuildGradle, withGradleProperties } = require('expo/config-plugins');

/**
 * Windows-only native build fix.
 *
 * React Native codegen can generate object paths longer than MAX_PATH (260).
 * Keep CMake/Ninja staging on a short path and let CMake hash long object paths.
 * The settings are injected during `expo prebuild`, so they survive regeneration
 * of the android/ directory.
 */
module.exports = function withAndroidCmakeFix(config) {
  if (process.platform !== 'win32') return config;

  const drive = process.cwd().charAt(0).toUpperCase();
  const stagingDirectory = `${drive}:/c`;

  config = withAppBuildGradle(config, (gradleConfig) => {
    let contents = gradleConfig.modResults.contents;

    if (!contents.includes('buildStagingDirectory')) {
      contents = contents.replace(
        /(android\s*\{\s*ndkVersion\s+rootProject\.ext\.ndkVersion)/,
        `$1

    // Windows MAX_PATH workaround for React Native codegen.
    externalNativeBuild {
        cmake {
            buildStagingDirectory = file("${stagingDirectory}")
        }
    }`,
      );
    }

    if (!contents.includes('CMAKE_OBJECT_PATH_MAX')) {
      contents = contents.replace(
        /(versionName\s+"[^"]+")/,
        `$1

        externalNativeBuild {
            cmake {
                arguments "-DCMAKE_OBJECT_PATH_MAX=128"
            }
        }`,
      );
    }

    gradleConfig.modResults.contents = contents;
    return gradleConfig;
  });

  config = withGradleProperties(config, (gradleConfig) => {
    const key = 'reactNativeArchitectures';
    const value = process.env.KHODROYAR_ANDROID_ARCHITECTURES || 'arm64-v8a';
    const existing = gradleConfig.modResults.find(
      (item) => item.type === 'property' && item.key === key,
    );
    if (existing) existing.value = value;
    else gradleConfig.modResults.push({ type: 'property', key, value });
    return gradleConfig;
  });

  return config;
};