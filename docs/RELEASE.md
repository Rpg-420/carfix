# Release build

This project uses Expo prebuild. The `android/` directory is generated and is
not committed. Two local config plugins keep the native build reproducible:

- `withAndroidCmakeFix`: Windows MAX_PATH workaround for React Native codegen.
- `withAndroidReleaseSigning`: injects a release signing config from local
  credentials.

`npm install` also runs `patch-package` and applies `patches/` (the Bluetooth
Classic library needs `BuildConfig` enabled on modern AGP versions).

## 1. Create a signing key (once)

Keep the keystore and passwords outside git. The default location is
`.secrets/`, which is ignored by git.

```bash
mkdir -p .secrets
keytool -genkeypair -v \
  -storetype JKS -keyalg RSA -keysize 2048 -validity 10000 \
  -alias khodroyar \
  -keystore .secrets/khodroyar-release.jks \
  -dname "CN=Khodroyar, O=Khodroyar, C=IR"
```

Create `.secrets/keystore.properties`:

```properties
storeFile=.secrets/khodroyar-release.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=khodroyar
keyPassword=YOUR_KEY_PASSWORD
```

Back up `.secrets/` somewhere safe. Losing the key means you cannot publish
updates for the same Android application id.

Environment variables are also supported:

```text
KHODROYAR_RELEASE_STORE_FILE
KHODROYAR_RELEASE_STORE_PASSWORD
KHODROYAR_RELEASE_KEY_ALIAS
KHODROYAR_RELEASE_KEY_PASSWORD
KHODROYAR_KEYSTORE_PROPERTIES   # optional path to a properties file
KHODROYAR_ANDROID_ARCHITECTURES # optional, default arm64-v8a
```

## 2. Build

```bash
# Optional: build all ABIs for a universal APK/AAB.
export KHODROYAR_ANDROID_ARCHITECTURES=arm64-v8a,armeabi-v7a,x86,x86_64

npx expo prebuild --platform android --clean --non-interactive
cd android
./gradlew assembleRelease bundleRelease
```

Outputs:

```text
android/app/build/outputs/apk/release/app-release.apk
android/app/build/outputs/bundle/release/app-release.aab
```

Without credentials the release build falls back to the debug signature and
prints a warning. Do not publish that artifact as a production release.

## 3. Verify

```bash
"$ANDROID_HOME/build-tools/36.0.0/apksigner" verify --print-certs \
  android/app/build/outputs/apk/release/app-release.apk
```

The certificate should be your release key, not `CN=Android Debug`.

## 4. Publish

1. Commit and tag: `git tag -a v1.2.0 -m "Khodroyar v1.2.0"`
2. Push: `git push origin main --follow-tags`
3. Create a GitHub Release for the tag.
4. Attach the APK (direct install) and AAB (Play Console).
