# FT차트온 / FlowerTiger

Windows와 Mac용 개인 차트 앱의 배포·자동 업데이트 채널입니다.

## 다운로드

[최신 버전과 사용 안내](https://github.com/FT-15/ft-charton-updates/releases/latest)

- Windows: `FTChartOn-Setup-<버전>.exe`
- Mac Apple Silicon: `FTChartOn-macOS-AppleSilicon-<버전>.dmg`
- Mac Intel: `FTChartOn-macOS-Intel-<버전>.dmg`

Mac은 DMG를 열어 앱을 Applications(응용 프로그램)로 옮겨 설치하세요. Apple Developer ID 서명·공증은 아직 없으므로 신규 다운로드의 최초 실행 차단은 남을 수 있습니다.

## 자동 업데이트

자동 업데이트 기능이 있는 기존 앱은 시작 약 15초 후, 실행 중에는 약 15분마다 최신 버전을 확인합니다. 앱 안 또는 OS의 업데이트 알림에서 업데이트를 누르면 다운로드·해시 검증·앱 교체·재시작을 진행합니다. 새 버전 알림을 꺼 둔 경우에는 먼저 켜세요. 이미 최신 버전이면 알림은 뜨지 않습니다.

Windows x64와 Mac arm64·x64 각각의 ZIP·JSON을 게시합니다. Mac은 Applications 또는 사용자 Applications에 설치되어 있고 사용자에게 앱 교체 권한이 있어야 합니다. DMG 안에서 실행하는 앱은 먼저 설치하세요.

0.4.10은 Windows 실제 업데이트 교체·네이티브 시작 확인을 검사했습니다. Mac Apple Silicon과 Intel에서도 구버전 0.4.6 및 현재 실행 경로로 실제 압축 해제·서명 검사·앱 교체·실행파일 시작 확인을 검사했습니다. 마지막 일반 GUI 다시 열기는 교체 검사에서 생략했으며, 앱의 일반 시작은 별도 패키지 검사로 확인했습니다. 공개 최신 채널의 세 플랫폼 파일·해시도 확인했습니다. 검사 보고서는 릴리스에 첨부합니다.

## 기존 설정과 연결

Windows의 기존 profile 및 Mac의 `~/Library/Application Support/FlowerTiger/FTChartOn` 경로를 유지합니다. 이 폴더를 삭제하지 마세요. 증권사 키·AI 인증·계좌 선택·조건 봇·차트 설정을 배포 파일에 넣거나 초기화하지 않습니다. 모의 설정 파일의 해시 보존을 검사했으며 실제 증권사·AI 서비스 로그인이나 실계좌 체결을 검사한 것은 아닙니다. 인증 만료·다른 PC의 토스 토큰 갱신·서비스의 재로그인 요구는 별개입니다.

업데이트 후 자동매매와 포착 봇은 중지 상태로 열립니다. 계좌·보유·미체결을 확인한 뒤 직접 재개하세요. 중지·종료·잠자기·네트워크 단절 중에는 손절·익절 감시가 지속되지 않습니다.

ZIP·플랫폼별 JSON은 자동 업데이트용이고 BuildInput은 빌드 자료입니다. 일반 설치는 Setup EXE 또는 DMG를 사용하세요. 제3자 저작권·라이선스 고지는 앱에 포함되어 있습니다.
