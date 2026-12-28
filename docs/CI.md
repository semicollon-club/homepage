# PR 검사와 배포 확인

1. Node 24에서 `npm ci`, `npm run lint`, `npm test`, `npm run build`를 실행한다. 브라우저 테스트용 CLI는 GitHub의 임시 도구 캐시에만 설치한다. 앱과 잠금 파일에는 추가하지 않는다.
2. 작업 브랜치에서 `main`으로 PR을 연다. 필수 검사 `Lint / Typecheck / Build`에는 위 검사 외에도 Chromium과 임시 PostgreSQL 16을 사용하는 테스트가 포함된다. 운영 PR은 같은 저장소의 `main`에서만 시작하며 운영자가 병합한다.
3. Actions 요약에서 연동한 백엔드 SHA와 gzip 기준 JS·CSS 크기, 변경된 화면을 확인한다. `browser-report`를 내려받아 `ci-results`에서 기준·현재·차이 이미지를, `playwright-report/index.html`에서 실패 화면과 실행 기록을 확인한다. 보관 기간은 7일이다.
4. 가로 넘침, 잘린 로고, 키보드 이동, 갤러리, 세션, 입부 신청 등 기능 오류는 병합을 차단한다. 의도한 디자인 변경도 있을 수 있어 픽셀 차이는 경고로 표시한다. 기준 이미지는 PR 대상 커밋을 같은 러너에서 빌드해 매번 생성한다.
5. Vercel이 배포 성공 이벤트를 보내면 개발, 운영, 공개 미리보기에서 SPA와 읽기 전용 API의 환경을 확인한다. 접근 제한된 미리보기는 우회하지 않고 검사 생략을 표시한다. 백엔드 SHA는 프론트엔드와 별도 관리한다.

브라우저 검사는 대상에 맞는 `semicollon-club/new_backend`의 `main` 또는 `production` 버전을 임시 러너에 빌드한다. 테스트용 데이터는 로컬 PostgreSQL에만 들어간다. 두 저장소에서 계약을 동시에 바꿀 때는 기존 프론트와 호환되는 API를 먼저 반영한다. 로그인과 지원서 제출은 실제 서비스에서 실행하지 않는다.
