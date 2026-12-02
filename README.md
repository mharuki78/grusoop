# 배곧회의실

Grusoop 오픈소스를 바탕으로 만든 AI 토론·문서 리뷰 공간입니다. Vercel은 웹 화면을 제공하고 AI 실행과 기록 저장은 연결한 PC의 로컬 서버가 맡습니다. 기존 데스크톱 실행 방식도 유지합니다.

## Windows 바탕화면 앱

이 PC에는 **배곧회의실** Windows 앱과 바탕화면 바로가기를 설치합니다. 아이콘을 더블클릭하면 앱 안에서 서버가 자동으로 시작되고 회의실 화면이 바로 열립니다. 별도 터미널, `npm start`, 웹의 로컬 서버 연결 버튼이 필요하지 않습니다. 앱을 종료하면 앱이 실행한 AI 프로세스도 함께 정리합니다.

설치 파일은 `app/desktop/release/BaegotMeetingRoom-1.0.0-Setup.exe`입니다. 다시 만들 때는 `app/desktop`에서 `npm ci` 후 `npm run dist:desktop`을 실행합니다. 앱에는 서버, 웹 화면, Electron 실행 환경과 터미널 모듈을 포함합니다. AI CLI는 PC에 설치하고 해당 AI에 로그인해 사용합니다.

## 웹 화면과 PC 연결

Node.js 22.18 이상과 PowerShell이 필요합니다. 저장소 루트에서 준비합니다.

```powershell
npm run setup
.\app\start.ps1 -WebOrigin 'https://baegot-meeting-room.vercel.app'
```

배포된 웹 화면을 Chrome으로 열고 **로컬 서버 연결**을 누르세요. Chrome이 로컬 네트워크 접근을 요청하면 허용합니다. 기본 서버 주소는 `http://127.0.0.1:8787`입니다. 서버 창은 사용하는 동안 열어 둡니다.

다른 배포 주소를 쓰면 `-WebOrigin`에 브라우저 주소의 출처(HTTPS 도메인만, 끝의 `/`와 경로 제외)를 정확히 입력하세요. 여러 주소는 쉼표로 구분합니다. 서버는 `127.0.0.1`에만 연결하며 임의의 Vercel 사이트는 허용하지 않습니다. macOS/Linux에서는 `BAEGOT_WEB_ORIGINS=https://배포주소 npm start`로 같은 서버를 실행할 수 있습니다.

PC의 AI CLI가 하나 이상 설치되고 로그인되어 있어야 실제 토론·리뷰·채팅을 사용할 수 있습니다. AI 서비스의 기존 계정과 이용 한도가 적용됩니다. Vercel만으로 AI CLI를 실행하지 않습니다. 휴대폰에서 접속하면 PC의 로컬 서버에 연결되지 않습니다.

연결에 실패하면 서버 실행 여부, 포트, `-WebOrigin`, Chrome의 사이트 설정에 있는 로컬 네트워크 권한을 확인하세요. Windows에서 PowerShell 실행 정책이 스크립트를 막으면 정책을 변경하는 대신 현재 PowerShell 창에서 다음처럼 실행할 수 있습니다.

```powershell
$env:BAEGOT_WEB_ORIGINS = 'https://baegot-meeting-room.vercel.app'
npm start
```

Vercel 프로젝트는 저장소 **루트**를 사용합니다. 루트의 `vercel.json`이 `app/web` 설치·빌드와 정적 출력 경로를 설정합니다. 로컬 API 서버는 배포 대상에 포함되지 않습니다.

검증 명령은 `npm test`, `npm run build`입니다. 연결·보안 테스트는 합성 데이터만 사용하며 실제 AI 호출은 수행하지 않습니다. 원본 라이선스와 로고 자산은 보존했습니다.

아래는 기반 프로젝트의 원본 안내입니다.

---

# Grusoop

**여러 AI가 함께 토론하고, 문서를 함께 리뷰합니다.**

Grusoop(그루숲)은 이미 쓰고 있는 AI 코딩 도구들(Claude Code, Codex, Gemini CLI, Antigravity, OpenCode 등)을 한 화면에 모아, 서로의 의견을 듣고 결론을 내게 하는 데스크톱 앱입니다. 한 사람, 한 AI의 생각 한 그루가 모여 생각의 숲을 이룬다는 뜻입니다.

![토론 결론 화면](app/desktop/store/screenshots/02-토론결론.png)

## 할 수 있는 것

- **아이디어 토론:** 주제를 던지면 여러 AI가 각자 다른 관점(사업, 사용자, 개발, 반대 의견)으로 라운드를 돌며 토론합니다. 끝나면 사회자 AI가 추천안, 합의점, 의견이 갈린 부분, 다음 할 일을 정리합니다.
- **문서 리뷰:** 기획서나 정책 문서(DOCX, PDF, PPTX, XLSX, HWPX, Markdown)를 올리면 리뷰어 AI들이 동시에 검토합니다. 반영할 의견만 고르면 수정본을 만들고, 원본과 바뀐 곳을 나란히 비교합니다.
- **CLI 채팅:** 각 AI의 CLI를 앱 안에서 채팅이나 터미널로 열고, 작업 폴더 안에서 문서를 만들고 고칩니다.
- **결과 공유:** 토론 결론이나 리뷰 결과를 링크로 공유하면 받는 사람은 로그인 없이 브라우저에서 읽기 전용으로 봅니다.

## 내려받기

[두잇랩 홈페이지](https://doitlab.dev)에서 받습니다.

- **Mac:** Apple 칩(arm64)과 Intel(x64) dmg. Developer ID로 서명·공증되어 있고, 새 버전이 나오면 앱이 알려 주고 스스로 업데이트합니다.
- **Windows:** [Microsoft Store](https://apps.microsoft.com/detail/9MSPQDDHRG27). 업데이트는 Store가 알아서 합니다.

앱을 쓰려면 AI CLI가 하나 이상 설치되어 로그인되어 있어야 합니다. 처음 실행하면 설치된 AI를 찾아 주고, 없으면 설치 방법을 안내합니다. OpenCode는 계정 없이 무료 모델로 써 볼 수 있습니다.

## 개인정보

계정과 로그인이 없습니다. 기록은 내 PC(`~/.ai-council`)에만 저장되고, AI에 보내는 내용은 PC에 설치된 AI CLI가 각 AI 회사로 직접 보냅니다. 직접 "링크가 있는 모든 사용자"로 공유한 결과만 공유 서버에 올라가고, 공유를 끄면 지워집니다. 자세한 내용은 [개인정보처리방침](https://grusoop-share.pages.dev/privacy)을 보세요.

## 구조

| 폴더 | 내용 |
|---|---|
| `app/web` | 화면 (React, Vite) |
| `app/server` | 로컬 서버 (Express). AI CLI 실행, 기록 저장, 문서 변환 |
| `app/desktop` | Mac·Windows 앱 (Electron). 서명, Microsoft Store 패키지, 자동 업데이트 |
| `app/share` | 공유 링크 서버 (Cloudflare Pages + Functions + KV) |
| `design` | 지원하는 AI 목록(`agent-catalog.json`), 로고 |

## 직접 실행하기

Node.js 20 이상이 필요합니다.

```bash
# 브라우저로 실행 (http://127.0.0.1:8787)
./app/start.sh

# 데스크톱 앱으로 실행
cd app/web && npm install && npm run build
cd ../server && npm install
cd ../desktop && npm install && npm start
```

설치 파일 만들기, 서명, Microsoft Store 패키지는 [`app/desktop/README.md`](app/desktop/README.md)를, 공유 서버 배포는 [`app/share/README.md`](app/share/README.md)를 보세요.

## 이 저장소에 대해

이 저장소에는 배포한 버전의 소스가 올라옵니다. 개발은 별도 저장소에서 하고, 새 버전을 낼 때마다 그 버전의 소스를 한 커밋으로 올립니다. 버그 제보와 제안은 Issues에 남겨 주세요.

## 상표

Claude, Claude Code, Codex, ChatGPT, Gemini, Antigravity, OpenCode를 비롯해 이 저장소에 나오는 AI 서비스 이름과 로고(`design/agent-icons/`, `app/web/public/agent-icons/`)는 각 회사의 상표입니다. Grusoop은 이들 회사와 제휴하거나 보증을 받은 제품이 아니며, 이름과 로고는 어떤 AI 도구와 연결되는지 보여 주는 용도로만 씁니다. 이 로고들은 아래 MIT 라이선스에 포함되지 않습니다.

## 라이선스

[MIT](LICENSE) © Doitlab
