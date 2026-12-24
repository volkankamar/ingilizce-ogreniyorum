#!/usr/bin/env bash
# LifeCards APK derleyici. Dış kütüphane yoktur; yalnızca Java 17+ ve Android SDK (platform 34, build-tools 35) gerekir.
# Kullanım:  ANDROID_HOME=/sdk/yolu ./build.sh     →  build/LifeCards.apk
# Yeni sürüm verirken CODE değerini bir artırın ve AYNI lifecards.jks anahtarını kullanın.
set -euo pipefail
CODE=1; NAME=1.0.0
cd "$(dirname "$0")"
BT="$ANDROID_HOME/build-tools/35.0.0"; JAR="$ANDROID_HOME/platforms/android-34/android.jar"
[ -f keystore.properties ] || { echo "keystore.properties ve lifecards.jks gerekli"; exit 1; }
rm -rf build; mkdir -p build/gen build/classes build/dex
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/base.apk -I "$JAR" --manifest AndroidManifest.xml --java build/gen -A ../../docs/lifecards \
  --min-sdk-version 24 --target-sdk-version 34 --version-code $CODE --version-name $NAME --auto-add-overlay ${DEBUG:+--debug-mode} build/res.zip
javac -nowarn -Xlint:-options -source 17 -target 17 -classpath "$JAR" -d build/classes $(find java build/gen -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$JAR" --output build/dex $(find build/classes -name '*.class')
(cd build/dex && zip -q ../base.apk classes.dex)
"$BT/zipalign" -f -p 4 build/base.apk build/aligned.apk
export KS_PASS; KS_PASS=$(sed -n 's/^storePassword=//p' keystore.properties)
"$BT/apksigner" sign --ks lifecards.jks --ks-key-alias lifecards --ks-pass env:KS_PASS --out build/LifeCards.apk build/aligned.apk
"$BT/apksigner" verify --min-sdk-version 24 build/LifeCards.apk && echo "Hazır: $(pwd)/build/LifeCards.apk"
