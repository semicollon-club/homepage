# 프로젝트 구조와 설계 규칙

## 페이지 구성

`src/Router.tsx`가 경로를 해석하고 `src/layouts/Layout.tsx`가 공통 헤더와 푸터를 제공한다. 페이지 단위 코드는 `src/pages`에 둔다. 홈은 `src/App.tsx`다. 디자인 변수와 공통 스타일은 `src/index.css`에서 관리한다. [디자인 가이드](DESIGN.md)를 참고한다.

| 주소 | 화면 | 편집할 파일 |
| --- | --- | --- |
| `/`, `/activities`, `/activities/:slug` | 홈, 전체 목록, 기록 | `src/data/activities.ts` |
| `/activities/algorithms/demo` | 정렬 실습 | `src/pages/SortingLabPage.tsx`, `src/lib/sorting.ts` |
| `/about`, `/schedule` | 소개, 일정 | `src/data/about.ts` |
| `/organization` | 임원과 부원 | `src/data/organization.ts` |
| `/recruit` | 가입 안내, 비회원 지원서, FAQ | `src/data/recruit.ts`, `src/components/ApplicationForm.tsx` |
| `/login`, `/login?mode=register` | 계정, 회원가입 | `src/pages/LoginPage.tsx` |
| `/asahi` | 공개 정보 검색 | `src/data/answers.ts`, `src/lib/answers.ts` |

## 활동 등록

`src/data/activities.ts`에서 가장 비슷한 항목을 복사한다. 이 목록에 추가된 내용은 빌드 결과에 포함된다. 공개 동의를 받은 자료만 사용한다.

1. `slug`에 고유한 영문 소문자·숫자·하이픈을 사용한다. 공개한 뒤에는 유지한다. 예를 들어 `gpu-inference`의 고정 주소는 `/activities/gpu-inference`다.
2. `title`, `topic`, `summary`, `notes`에는 이름·분야·영문 요약·제작 기록을 넣는다. `author`에 공개 가능한 제작자 이름이나 동아리명을 명시한다.
3. `type`은 `project`, `research`, `study` 중에서 고른다. `tags`에는 기술 이름을, `aliases`에는 한글 이름과 검색어를 쓴다. `artwork`는 디자인 가이드에 있는 값 중 하나를 쓴다.
4. `destination`은 작품명을 누르면 열릴 실제 주소와 링크 문구다. 외부는 확인된 HTTPS 주소를 넣는다. 내부 실습은 검토한 페이지 컴포넌트를 Router에 등록하고 `Destination` 타입에 경로를 추가한다. 외부 코드나 HTML을 입력받지 않는다.
5. 서비스가 중단되면 `destination`을 제거한다. 제목은 자동으로 Notes를 연다. `resources`에 논문·코드 등 공개 자료를, `related`에 연관 기록의 slug를 넣는다.
6. `featured: true`를 지정하면 홈 목록과 갤러리에 함께 노출된다. 배열 순서가 기본 정렬이다. 전체 목록에서 대표작과 일반 기록을 모두 검색할 수 있다.
7. Node.js 24에서 `node --test tests/archive.test.mjs tests/sorting.test.mjs`, `npm run lint`, `npm run build`를 실행한다. 미리보기에서 제목과 Notes의 목적지를 모두 확인한다. 변경은 프론트 배포 시 공개된다.

## 라우팅

- 새 경로는 `src/Router.tsx`의 `routes`에 컴포넌트와 제목을 등록한다. 주요 메뉴에 노출할 항목만 `src/data/apps.ts`에 추가한다.
- 내부 이동은 `<Link to="/recruit#apply">` 또는 `navigate('/recruit#apply')`를 쓴다. 기존 홈과 소개 화면의 해시 주소는 `redirects`에서 연결한다. 없는 경로와 없는 기록은 404 화면을 쓴다.
- 검색과 분류는 `/activities?q=GPU&type=project`처럼 주소에 기록한다. 입력 중에는 `replaceState`로 현재 기록을 갱신하고 상세로 이동할 때 스크롤과 초점을 저장한다.

## API 및 공개 범위

API는 `src/lib/api.ts`로 호출한다. 계정은 `useAuth()`를 사용한다. 배포 시 Vercel의 `/api/*` 전달 규칙이 SPA 규칙보다 먼저 와야 한다.

- 모집 서버에서 `APPLICATIONS_OPEN=false`로 설정하고 재시작하면 `GET /applications/status`가 마감을 표시하고 제출 요청도 거절한다. 기본값은 `true`다. 상태 조회가 없는 이전 서버와 연결하면 모집 상태를 단정하지 않고 기존 양식을 제공한다.
- Asahi는 공개 자료와 활동 검색 결과에서 답을 찾고 출처로 연결한다. 입력은 현재 탭의 컴포넌트 상태에만 둔다. Discord 메시지, 봇 실행 환경, 지원서, 로그인 정보는 조회하지 않는다.
- `src/data` 변경은 코드 검토와 배포를 거친다. 웹에서 활동 작성 및 승인, Discord 봇의 실시간 호출은 후속 작업이다.

## 네이밍 규칙

- 컴포넌트 파일: `PascalCase.tsx` (예: `MemberCard.tsx`)
- 훅 파일: `useXxx.ts` (예: `useTheme.ts`)
- 유틸/일반 모듈·데이터: `camelCase.ts`
- 폴더: `camelCase` 또는 `kebab-case` 중 하나로 팀 내 통일

## 컴포넌트 작성 규칙

- 하나의 파일에는 하나의 주요 컴포넌트를 export 합니다.
- props는 `interface` 또는 `type`으로 명시적으로 타입을 정의합니다.
- 상태·로직이 복잡해지면 커스텀 훅으로 분리합니다.
- 스타일은 컴포넌트별 일반 CSS 파일로 작성합니다 (CSS-in-JS·Tailwind 미도입 — 팀 결정 사항).

## 향후 도입 검토 항목 (결정 후 이 문서에 반영)

- 상태관리: 전역 상태가 필요해지면 검토 (Context / Zustand 등)
- 코드 포맷터: Prettier 도입 여부
- 백엔드·DB·인증: `docs/ROADMAP.md` 6단계 실험 트랙 참조

> 위 항목은 팀 논의로 결정하고, 결정 사항을 이 문서와 ROADMAP에 기록합니다.
