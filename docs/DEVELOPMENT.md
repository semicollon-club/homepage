# 개발 환경 세팅

## 사전 요구사항

| 도구 | 권장 버전 | 확인 명령 |
| --- | --- | --- |
| Node.js | 20 LTS 이상 | `node -v` |
| npm | 10 이상 | `npm -v` |
| Git | 최신 | `git --version` |

> Node 버전은 팀 내에서 통일하는 것을 권장합니다. `nvm`(Windows는 `nvm-windows`)으로 버전을 맞추면 편합니다.

## 최초 설정

```bash
git clone https://github.com/semicollon-club/homepage.git
cd homepage
npm install
```

## 개발 서버

```bash
npm run dev
```

- 기본 주소: `http://localhost:5173`
- 저장 시 HMR(Hot Module Replacement)로 자동 반영됩니다.

## 빌드 / 미리보기

```bash
npm run build     # tsc 타입 검사 + vite 프로덕션 빌드 -> dist/
npm run preview   # dist/ 결과를 로컬 서버로 확인
```

## 린트

```bash
npm run lint
```

- 커밋/PR 전에 린트를 통과시키는 것을 원칙으로 합니다.

## 권장 에디터 세팅 (VS Code)

- 확장: **ESLint/oxc**, **Prettier**(선택), **TypeScript** 내장 사용
- 저장 시 자동 포맷을 사용한다면 팀에서 규칙을 통일하세요.

## 자주 겪는 문제

- **의존성 오류**: `node_modules`와 `package-lock.json`이 꼬였다면
  `rm -rf node_modules package-lock.json && npm install` (Windows PowerShell:
  `Remove-Item -Recurse -Force node_modules, package-lock.json; npm install`).
- **포트 충돌**: 5173 포트가 사용 중이면 Vite가 자동으로 다른 포트를 잡거나,
  `npm run dev -- --port 3000`으로 지정할 수 있습니다.

## 백엔드 연동 (로그인 기능 로컬 개발)

프론트만 개발할 때는 이 절이 필요 없습니다. 로그인·회원 기능까지 로컬에서 확인하려면:

1. [semicollon-club/new_backend](https://github.com/semicollon-club/new_backend) 저장소를 로컬로 실행 (`README.md` 참조, DB 접속 정보는 운영진에게)
2. 백엔드 주소가 기본값(`http://localhost:8788`)과 다르면 이 저장소 루트에 `.env.local` 생성:

```
VITE_API_URL=http://localhost:8788
```

백엔드를 띄우지 않아도 활동 검색, 상세, Sorting Lab, 공개 Q&A가 작동합니다(활동은 코드에 든 사본이 보입니다). 계정, 지원서 제출, 글 관리는 API가 필요합니다.

운영 DB 없이 폼을 시험하려면 `new_backend` 저장소에서 `npm ci` 후 아래 명령을 실행하세요. 데이터는 프로세스 종료 시 사라집니다. 테스트 전용 값만 입력하세요.

```bash
node --import tsx --input-type=module -e "import {makeApp} from './tests/helpers.ts'; makeApp().app.listen(8788,'localhost')"
```

글 관리 화면(`/manage`)까지 시험하려면 `makeApp()`을 `makeApp({opsAdminIds:{includes:()=>true}})`로 바꿉니다. 이 임시 서버에서는 가입한 계정이 모두 운영진이 되고, 활동 목록은 비어 있는 상태로 시작합니다.

프론트의 기본 주소는 `http://localhost:5173`입니다. 프론트에 별도 `VITE_API_URL`이 지정되어 있으면 실제 요청이 테스트 서버로 전달되는지 먼저 확인하세요.

배포(Vercel)에서는 `VITE_API_URL`을 쓰지 않습니다. `/api/*` 요청을 `vercel.json`의 rewrites가 백엔드로 넘기므로, 백엔드 주소가 바뀌면 `vercel.json`을 고쳐 배포합니다.
