#!/usr/bin/env bash
# أطلال — manual APK build (no Gradle):
#   sync web/ -> app/assets -> aapt2 compile/link -> javac -> d8
#   -> zip classes.dex -> zipalign -> apksigner
# Needs an Android SDK (build-tools 34 + platform android-34) and JDK 17.
# Point ANDROID_HOME / JAVA_HOME at them, or let it fall back to the
# egypt-offline-map project's borrowed copies when present.
# Optional: OUT=/path/app.apk VERSION_CODE=10 VERSION_NAME=3.3
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BORROWED="$HOME/workspace/egypt-offline-map/tools"
SDK="${ANDROID_HOME:-$BORROWED/android-sdk}"
BT="$SDK/build-tools/34.0.0"
ANDROID_JAR="$SDK/platforms/android-34/android.jar"
export JAVA_HOME="${JAVA_HOME:-$BORROWED/jdk17}"
export PATH="$JAVA_HOME/bin:$PATH"

APP="$ROOT/app"
BUILD="$ROOT/build/apk"
OUT="${OUT:-$ROOT/atlal.apk}"

mkdir -p "$BUILD" "$(dirname "$OUT")"
rm -rf "$BUILD"/*

echo "== sync web assets (runtime files only; no build scripts/fonttest)"
rm -rf "$APP/assets"
mkdir -p "$APP/assets"
cp -a "$ROOT/web/index.html" "$ROOT/web/manifest.webmanifest" "$APP/assets/"
cp -a "$ROOT/web/css" "$ROOT/web/js" "$ROOT/web/icons" "$ROOT/web/img" "$APP/assets/"
# Recitation audio (594 verses, mono 32kbps) ships inside the APK for offline listening:
cp -a "$ROOT/web/audio" "$APP/assets/"
# Only fonts the v2 CSS references (the rest stay in web/fonts for the
# browser preview / future use, out of the APK to keep it lean):
mkdir -p "$APP/assets/fonts"
for f in ScheherazadeNew-Regular.ttf ScheherazadeNew-Bold.ttf \
         ArefRuqaa-Regular.ttf ArefRuqaa-Bold.ttf \
         Amiri-Regular.ttf Amiri-Bold.ttf 'NotoKufiArabic[wght].ttf'; do
  cp -a "$ROOT/web/fonts/$f" "$APP/assets/fonts/"
done

echo "== aapt2 compile resources"
"$BT/aapt2" compile --dir "$APP/res" -o "$BUILD/res.zip"

echo "== aapt2 link"
"$BT/aapt2" link \
  -o "$BUILD/unsigned.apk" \
  -I "$ANDROID_JAR" \
  --manifest "$APP/AndroidManifest.xml" \
  -A "$APP/assets" \
  --min-sdk-version 26 \
  --target-sdk-version 34 \
  --version-code "${VERSION_CODE:-10}" \
  --version-name "${VERSION_NAME:-3.3}" \
  "$BUILD/res.zip"

echo "== javac"
mkdir -p "$BUILD/classes"
mapfile -t JAVA_SOURCES < <(find "$APP/src" -name '*.java')
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$ANDROID_JAR" \
  -d "$BUILD/classes" \
  "${JAVA_SOURCES[@]}"

echo "== d8"
mapfile -t CLASS_FILES < <(find "$BUILD/classes" -name '*.class')
"$BT/d8" --lib "$ANDROID_JAR" --min-api 26 \
  --output "$BUILD" "${CLASS_FILES[@]}"

echo "== add dex"
(cd "$BUILD" && zip -q unsigned.apk classes.dex)

echo "== zipalign"
"$BT/zipalign" -f 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"

echo "== keystore + sign"
KS="$ROOT/build/debug.keystore"
mkdir -p "$(dirname "$KS")"
if [ ! -f "$KS" ]; then
  keytool -genkeypair -keystore "$KS" -storepass android -keypass android \
    -alias muallaqat -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Muallaqat, O=Ahmed, C=EG" > /dev/null 2>&1
fi
"$BT/apksigner" sign --ks "$KS" --ks-pass pass:android --key-pass pass:android \
  --out "$OUT" "$BUILD/aligned.apk"

echo "== verify"
"$BT/apksigner" verify --verbose "$OUT"
"$BT/aapt2" dump badging "$OUT"
"$BT/aapt2" dump permissions "$OUT"
ls -la "$OUT"
