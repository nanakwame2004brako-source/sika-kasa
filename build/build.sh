#!/usr/bin/env bash
# Builds and signs the APK named after versionName in AndroidManifest.xml. Run from the app folder: bash build/build.sh <empty work folder>
# Always build with this script. 3.5.0 and 3.6.0 were built another way and packed assets/img\\... with backslashes, so no picture or font loaded on Android.
# It never overwrites an APK. It always signs with build/sika_kasa_debug.jks: another key would force an uninstall, which wipes the records.
set -euo pipefail
B="$1"
JDK="C:/Users/User/.jdk/jdk-17.0.21.1+2/bin"
SDK="C:/Users/User/AppData/Local/Android/Sdk"
BT="$SDK/build-tools/34.0.0"
AJ="$SDK/platforms/android-34/android.jar"
PY="/c/Users/User/AppData/Local/Programs/Python/Python312/python.exe"
V=$(sed -n 's/.*versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml)
OUT="SIKAKWAN_v$V.apk"
[ ! -e "$OUT" ] || { echo "$OUT exists. Raise versionName and versionCode first."; exit 1; }
# The key's password lives in build/keystore.pass, never in this script. Without that file and the .jks the app cannot be updated.
[ -s build/keystore.pass ] || { echo "build/keystore.pass is missing"; exit 1; }
grep -q "const VERSION = '$V'" assets/app.js || { echo "VERSION in assets/app.js is not $V"; exit 1; }
node tests/sms.test.js | tail -1
node tests/book.test.js | tail -1
node tests/categories.test.js | tail -1
rm -rf "$B"; mkdir -p "$B/classes" "$B/dex"
export PATH="$JDK:$PATH"
"$BT/aapt2" compile --dir res -o "$B/res.zip"
"$BT/aapt2" link -I "$AJ" --manifest AndroidManifest.xml -A assets --java "$B/gen" -o "$B/unsigned.apk" "$B/res.zip"
"$JDK/javac" -nowarn -Xlint:-options -source 8 -target 8 -bootclasspath "$AJ" -d "$B/classes" src/com/nkbhd/sikakasa/*.java "$B/gen/com/nkbhd/sikakasa/R.java"
"$JDK/java" -cp "$BT/lib/d8.jar" com.android.tools.r8.D8 --release --min-api 24 --lib "$AJ" --output "$B/dex" "$B"/classes/com/nkbhd/sikakasa/*.class
"$PY" -c "import zipfile,sys; z=zipfile.ZipFile(sys.argv[1],'a',zipfile.ZIP_DEFLATED); z.write(sys.argv[2],'classes.dex'); z.close()" "$B/unsigned.apk" "$B/dex/classes.dex"
"$BT/zipalign" -f -p 4 "$B/unsigned.apk" "$B/aligned.apk" 2>/dev/null
"$JDK/java" -jar "$BT/lib/apksigner.jar" sign --ks build/sika_kasa_debug.jks --ks-pass file:build/keystore.pass --v4-signing-enabled false --out "$OUT" "$B/aligned.apk"
"$JDK/java" -jar "$BT/lib/apksigner.jar" verify --print-certs "$OUT" | grep "certificate SHA-256"
"$BT/zipalign" -c 4 "$OUT"
"$BT/aapt" dump badging "$OUT" | grep -E "^package|uses-permission"
"$PY" -c "import zipfile,sys; z=zipfile.ZipFile(sys.argv[1]); assert z.testzip() is None; print(sorted(i.filename for i in z.infolist() if i.filename.startswith('assets')))" "$OUT"
"$PY" build/check_assets.py "$OUT" assets || { rm -f "$OUT"; exit 1; }
echo "built $OUT"
