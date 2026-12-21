#!/bin/bash
set -euo pipefail
flavor="$1"; expected="$2"
mkdir -p build stage dist
curl --fail --location --retry 3 "https://github.com/FT-15/ft-charton-updates/releases/download/v0.4.6/FTChartOn-macOS-$flavor-0.4.6.zip" -o build/input.zip
echo "$expected  build/input.zip" | shasum -a 256 -c -
ditto -x -k build/input.zip build/unpacked
app="$PWD/stage/FT차트온.app"
ditto build/unpacked/FT차트온.app "$app"
(cd "$app" && shasum -a 256 -c "$OLDPWD/build/unpacked/FTChartOn.payload.sha256" >/dev/null)
curl --fail --location --retry 3 'https://github.com/FT-15/ft-charton-updates/releases/download/v0.4.15/FTChartOn-BuildInput-0.4.15.zip' -o build/payload0415.zip
echo 'a96a1dc88a94ba09a392cdd6c7f21690173bd75bf0cf94264d0eedf4d283ae13  build/payload0415.zip' | shasum -a 256 -c -
ditto -x -k build/payload0415.zip build/payload0415
ditto build/payload0415/app "$app/Contents/Resources/app"
ditto build/payload0415/ui "$app/Contents/Resources/ui"
ent="$PWD/build/unpacked/FTChartOn.entitlements.plist"
# Electron's generic executable name is treated as a development runtime on macOS.
# Rename it like a packaged product before signing so UI paths/updater use packaged mode.
mv "$app/Contents/MacOS/Electron" "$app/Contents/MacOS/FTChartOn"
/usr/libexec/PlistBuddy -c 'Set :CFBundleExecutable FTChartOn' "$app/Contents/Info.plist"
/usr/libexec/PlistBuddy -c 'Set :CFBundleShortVersionString 0.4.15' "$app/Contents/Info.plist"
/usr/libexec/PlistBuddy -c 'Set :CFBundleVersion 0.4.15' "$app/Contents/Info.plist"
node - "$app" <<'JS'
const fs=require('fs'),p=require('path'),root=process.argv[2];
const file=p.join(root,'Contents/Resources/app/package.json');const pkg=JSON.parse(fs.readFileSync(file));pkg.version='0.4.15';fs.writeFileSync(file,JSON.stringify(pkg,null,2));
const updater=p.join(root,'Contents/Resources/app/src/ft-mac-updater.mjs');fs.writeFileSync(updater,fs.readFileSync(updater,'utf8').replaceAll('/Contents/MacOS/Electron','/Contents/MacOS/FTChartOn'));
JS
# Old shipped updaters call Electron. A signed native forwarder preserves compatibility
# while starting the actual packaged executable under its correct name.
cat > build/compat-launcher.c <<'C'
#include <mach-o/dyld.h>
#include <unistd.h>
#include <stdint.h>
#include <limits.h>
#include <string.h>
#include <stdio.h>
int main(int argc,char **argv){
 char source[PATH_MAX],target[PATH_MAX];uint32_t length=sizeof(source);
 if(_NSGetExecutablePath(source,&length))return 126;
 char *slash=strrchr(source,'/');if(!slash)return 126;*slash=0;
 if(snprintf(target,sizeof(target),"%s/FTChartOn",source)>=(int)sizeof(target))return 126;
 argv[0]=target;execv(target,argv);return 127;
}
C
/usr/bin/clang -Os build/compat-launcher.c -o "$app/Contents/MacOS/Electron"
codesign --force --sign - --options runtime --entitlements "$ent" "$app/Contents/MacOS/Electron"
while IFS= read -r -d '' item; do
 case "$item" in */Contents/MacOS/*|*/Versions/*/'Electron Framework') continue ;; esac
 if /usr/bin/file -b "$item" | /usr/bin/grep -q 'Mach-O'; then
  codesign --force --sign - --options runtime --entitlements "$ent" "$item"
 fi
done < <(find "$app/Contents/Frameworks" -depth -type f -print0)
while IFS= read -r -d '' item; do
 codesign --force --sign - --options runtime --entitlements "$ent" "$item"
done < <(find "$app/Contents/Frameworks" -depth \( -name '*.app' -o -name '*.framework' -o -name '*.dylib' \) -print0)
codesign --force --sign - --options runtime --entitlements "$ent" "$app"
codesign --verify --deep --strict "$app"
arch=x64; [[ "$flavor" != AppleSilicon ]] || arch=arm64
mkdir -p build/update-stage
ditto "$app" "build/update-stage/FT차트온.app"
cp "$ent" build/update-stage/FTChartOn.entitlements.plist
update_zip="$PWD/dist/FTChartOn-0.4.15-darwin-$arch.zip"
ditto -c -k --sequesterRsrc build/update-stage "$update_zip"
node scripts/write-update-manifest-0415.cjs "$update_zip" darwin "$arch"
ln -s /Applications stage/Applications
cat > stage/설치안내.txt <<'TXT'
FT차트온 0.4.15 — DMG 개인용 시험 배포

1. 실행 중인 FT차트온을 완전히 종료하세요.
2. FT차트온 앱을 옆의 Applications 폴더로 끌어 놓으세요.
3. Applications에서 FT차트온을 실행하세요. 터미널 명령은 필요하지 않습니다.
4. Apple 개발자 확인/실행 차단 안내가 나오면 시스템 설정 > 개인정보 보호 및 보안에서 해당 FT차트온의 '확인 없이 열기'가 제공되는지 확인하세요. 제공되지 않거나 계속 손상됨으로 나오면 중단하고 화면을 보내주세요.

Apple Developer ID 서명·공증은 없습니다. 이 DMG는 Mac에서 로컬 임시 서명한 시험 배포입니다. macOS가 다운로드한 앱을 신뢰한다는 뜻은 아닙니다.
앱만 교체하며 기존 개인 설정 경로 ~/Library/Application Support/FlowerTiger/FTChartOn 은 유지합니다. 이 폴더를 삭제하지 마세요.
이전 설치 스크립트로 ~/Applications에 설치했다면 두 앱이 남을 수 있습니다. 새로 복사한 /Applications의 앱을 실행하고 Dock 아이콘도 새 앱으로 바꾸세요.
배포 파일에는 계좌·AI 인증 정보가 없습니다. 인증 만료나 서비스의 재로그인 요구까지 방지하지는 않습니다.
설치 경로가 바뀌면 macOS 알림·접근 권한을 다시 확인해야 할 수 있습니다.
TXT
name="FTChartOn-macOS-$flavor-0.4.15.dmg"
created=0
for attempt in 1 2 3; do
 if hdiutil create -volname 'FT차트온 설치' -srcfolder stage -format UDZO -ov "dist/$name"; then created=1; break; fi
 sleep "$((attempt*2))"
done
[[ "$created" == 1 ]]
hdiutil verify "dist/$name"
mkdir -p build/mounted
hdiutil attach -readonly -nobrowse -mountpoint "$PWD/build/mounted" "dist/$name"
mounted="$PWD/build/mounted/FT차트온.app"
codesign --verify --deep --strict "$mounted"
test "$(readlink build/mounted/Applications)" = /Applications
profile="$HOME/Library/Application Support/FlowerTiger/FTChartOn"
mkdir -p "$profile"
printf 'preserve-this-setting\n' > "$profile/dmg-test-preserve.txt"
env -i HOME="$HOME" USER="$USER" PATH=/usr/bin:/bin:/usr/sbin:/sbin TMPDIR="$TMPDIR" "$mounted/Contents/MacOS/FTChartOn" > build/native-start.log 2>&1 &
app_pid=$!
ok=0
for ((i=0;i<60;i++)); do
 marker="$profile/userData/updates/started.json"
 if [[ -f "$marker" ]] && [[ "$(plutil -extract version raw -o - "$marker" 2>/dev/null || true)" == 0.4.15 ]]; then
  kill -0 "$app_pid"; ok=1; break
 fi
 kill -0 "$app_pid" 2>/dev/null || break
 sleep 1
done
if [[ "$ok" != 1 ]]; then
 tail -80 build/native-start.log
 find "$profile" -name 'started.json' -o -name 'desktop.log'
 [[ ! -f "$profile/.kr-chart/desktop.log" ]] || tail -60 "$profile/.kr-chart/desktop.log"
 exit 1
fi
test "$(cat "$profile/dmg-test-preserve.txt")" = preserve-this-setting
kill "$app_pid"
sleep 3
mkdir -p work outputs/FT차트온-0.4.15
FT_AUTOTRADE_APP="$mounted/Contents/Resources/app" node scripts/test-autotrade-0415.cjs
cp outputs/FT차트온-0.4.15/자동매매-검증.json "dist/FTChartOn-$flavor-autotrade-tests.json"
FT_AUTOTRADE_APP="$mounted/Contents/Resources/app" node scripts/test-scan-0415.cjs
cp outputs/FT차트온-포착실매매-0.4.15/Scan-integration-tests.json "dist/FTChartOn-$flavor-scan-tests.json"
FT_AUTOTRADE_APP="$mounted/Contents/Resources/app" node scripts/test-easy-host-0415.cjs
cp outputs/FT차트온-단타-0.4.15/Host-integration-tests.json "dist/FTChartOn-$flavor-easy-tests.json"
node scripts/test-easy-rules-0415.mjs
cp outputs/FT차트온-단타-0.4.15/Rules-tests.json "dist/FTChartOn-$flavor-rules-tests.json"
FT_AUTOTRADE_APP="$mounted/Contents/Resources/app" node scripts/test-ai-host-0415.cjs
cp outputs/FT차트온-AI자동매매-0.4.15/AI-host-tests.json "dist/FTChartOn-$flavor-ai-tests.json"
node scripts/test-ai-selector-0415.mjs
cp outputs/FT차트온-AI자동매매-0.4.15/AI-selector-tests.json "dist/FTChartOn-$flavor-ai-selector-tests.json"
FT_UPDATE_ZIP="$update_zip" FT_UPDATE_FLAVOR="$flavor" node scripts/test-mac-update-0415.mjs
FT_CATCH_DIST="$mounted/Contents/Resources/app/dist" FT_CATCH_REPORT="dist/FTChartOn-$flavor-24h-catch-tests.json" node scripts/test-catch-24h-0415.mjs
FT_UI_APP="$mounted" FT_UI_ENT="$ent" FT_UI_OUTPUT="$PWD/build/ui-$flavor" node scripts/test-ui-layout-0415.cjs
cp "build/ui-$flavor/UI-layout-tests.json" "dist/FTChartOn-$flavor-ui-layout-tests.json"
for image in build/ui-$flavor/*.png; do cp "$image" "dist/FTChartOn-$flavor-$(basename "$image")"; done
FT_UI_APP="$mounted" FT_UI_ENT="$ent" FT_UI_OUTPUT="$PWD/build/feedback-$flavor" node scripts/test-feedback-0415.cjs
cp "build/feedback-$flavor/Feedback-tests.json" "dist/FTChartOn-$flavor-feedback-tests.json"
for image in build/feedback-$flavor/*.png; do cp "$image" "dist/FTChartOn-$flavor-$(basename "$image")"; done
hdiutil detach "$PWD/build/mounted"
(cd dist && shasum -a 256 "$name" > "$name.sha256")
cat > "dist/$name.verification.txt" <<TXT
Architecture: $(uname -m)
macOS: $(sw_vers -productVersion)
DMG verify: PASS
Nested code signatures: PASS (ad-hoc, no Developer ID)
DMG Applications shortcut: PASS
Normal native app startup on macOS runner: PASS (no selftest flag)
Unmodified profile location and preservation sentinel: PASS
Downloaded-app Gatekeeper approval/notarization: NOT VERIFIED / NOT NOTARIZED
Real account trades and live provider login on Mac: NOT TESTED; native update fixture results are attached
TXT
