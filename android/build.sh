#!/bin/sh
# Construit l'APK « un seul téléphone » à partir du dossier public/.
#
# Outils (Ubuntu ou Debian) :
#   apt install openjdk-21-jdk-headless aapt apksigner zipalign dalvik-exchange \
#               android-sdk-platform-23 zip
#
# La clé de signature doit rester la même d'une version à l'autre, sinon Android
# refuse la mise à jour. Elle est créée au premier lancement et n'est pas versionnée.
#   UC_KEYSTORE=/chemin/cle.keystore UC_KEYSTORE_PASS=… ./android/build.sh
set -eu

here=$(cd "$(dirname "$0")" && pwd)
public="$here/../public"
out="$here/build"
jar=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
dx=${DX:-dalvik-exchange}
keystore=${UC_KEYSTORE:-$here/signing.keystore}
password=${UC_KEYSTORE_PASS:-undercover}
version_code=$(date -u +%y%m%d%H)
version_name=${UC_VERSION:-1.0}

rm -rf "$out"
mkdir -p "$out/assets/www" "$out/classes"

# Le jeu, sans le service worker : l'appli contient déjà tous les fichiers.
cp -R "$public/." "$out/assets/www/"
rm "$out/assets/www/sw.js"

aapt2 compile --dir "$here/res" -o "$out/res.zip"
aapt2 link -o "$out/base.apk" -I "$jar" --manifest "$here/AndroidManifest.xml" \
  -A "$out/assets" --min-sdk-version 26 --target-sdk-version 34 \
  --version-code "$version_code" --version-name "$version_name" "$out/res.zip"

javac -Xlint:-options -source 8 -target 8 -encoding utf-8 -bootclasspath "$jar" \
  -d "$out/classes" $(find "$here/src" -name '*.java')
"$dx" --dex --min-sdk-version=26 --output="$out/classes.dex" "$out/classes"
(cd "$out" && zip -q base.apk classes.dex)

if [ ! -f "$keystore" ]; then
  keytool -genkeypair -keystore "$keystore" -storepass "$password" -keypass "$password" \
    -alias undercover -keyalg RSA -keysize 3072 -validity 10000 -dname "CN=Undercover"
fi
zipalign -f 4 "$out/base.apk" "$out/aligned.apk"
apksigner sign --ks "$keystore" --ks-pass "pass:$password" --ks-key-alias undercover \
  --out "$out/undercover.apk" "$out/aligned.apk"
apksigner verify "$out/undercover.apk"
echo "APK prêt : $out/undercover.apk"
