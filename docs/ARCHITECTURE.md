# 프로젝트 구조와 설계 규칙

## 페이지 구성

`src/Router.tsx`가 경로를 해석하고 `src/layouts/Layout.tsx`가 공통 헤더와 푸터를 제공한다. 페이지 단위 코드는 `src/pages`에 둔다. 홈은 `src/App.tsx`다. 디자인 변수와 공통 스타일은 `src/index.css`에서 관리한다. [디자인 가이드](DESIGN.md)를 참고한다.

| 주소 | 화면 | 편집할 파일 |
| --- | --- | --- |
| `/`, `/activities`, `/activities/:slug` | 홈, 전체 목록, 기록 | 글은 `/manage`에서 쓴다. 화면은 `src/components/WorkIndex.tsx`, `src/pages/ActivityPage.tsx` |
| `/manage`, `/manage/new`, `/manage/edit/:slug` | 글 관리 | `src/pages/ManagePage.tsx`, `src/components/PostEditor.tsx` |
| `/activities/algorithms/demo` | 정렬 실습 | `src/pages/SortingLabPage.tsx`, `src/lib/sorting.ts` |
| `/about`, `/schedule` | 소개, 일정 | `src/data/about.ts` |
| `/organization` | 임원과 부원 | `src/data/organization.ts` |
| `/recruit` | 가입 안내, 비회원 지원서, FAQ | `src/data/recruit.ts`, `src/components/ApplicationForm.tsx` |
| `/login`, `/login?mode=register` | 계정, 회원가입 | `src/pages/LoginPage.tsx` |
| `/asahi` | 공개 정보 검색 | `src/data/answers.ts`, `src/lib/answers.ts` |

## 활동 등록

글은 백엔드 DB에 저장되고, 저장하면 바로 사이트에 반영된다. 개발 사이트와 실서비스의 글은 따로다. 공개 동의를 받은 자료만 올린다.

**권한** 이 사이트에 가입한 뒤 운영진에게 아이디를 알려 주면, 운영진이 `/manage`의 Editors에 추가한다. 운영진은 백엔드의 `OPS_ADMIN_IDS`로 정한다. 권한이 생기면 Account, Work, 글 화면에 관리 링크가 보인다.

1. New post에서 제목을 쓰면 주소(Address)가 따라 정해진다. 한글 제목이면 영문 소문자·숫자·하이픈으로 직접 쓴다. 공개한 동안에는 주소를 바꿀 수 없다.
2. Topic, Summary, Notes에 분야·영문 요약·제작 기록을 쓴다. Made by에는 공개 가능한 제작자 이름이나 동아리명을 쓴다. Notes는 빈 줄로 문단을 나누고 `## 소제목`, `- 목록`, `**굵게**`, `` `코드` ``, `[글자](https://…)`와 ```` ``` ````로 감싼 코드 블록을 쓸 수 있다. HTML은 글자 그대로 보인다.
3. Main link는 작품명을 누르면 열릴 실제 주소다. 확인된 HTTPS 주소나 `/asahi` 같은 사이트 안의 경로를 넣는다. 비우면 제목이 Notes를 연다. 서비스가 중단되면 이 링크만 지운다.
4. Tags에는 기술 이름을, Search words에는 한글 이름과 다른 표기를 쓴다. Search words는 화면에 보이지 않지만 검색과 Asahi 답변에 쓰인다.
5. Preview로 확인하고 Publish를 누른다. 초안(Save draft)은 편집 권한이 있는 사람에게만 보인다. 저장하지 않은 내용은 쓰던 브라우저에 남는다.
6. 목록의 화살표로 순서를 바꾼다. 홈에는 Home page를 켠 글이 같은 순서로 나온다. 내릴 때는 Unpublish, 지울 때는 그다음 Delete draft를 누른다.

사이트 안에서 도는 실습은 검토한 페이지 컴포넌트를 `src/Router.tsx`에 등록하고 그 경로를 Main link에 넣는다. 새 그림은 `src/components/Artwork.tsx`에 그리고 `src/data/activities.ts`의 `artworks`에 이름을 추가한다. 글 화면에서 사진을 올리는 기능은 아직 없다.

`src/data/activities.ts`의 `savedActivities`는 서버에 연결하지 못했을 때 보여 주는 사본이다. 평소에는 화면에 나오지 않으므로 글을 여기에 쓰지 않는다. 공개를 철회한 글이 이 목록에도 있으면 함께 지운다.

## 라우팅

- 새 경로는 `src/Router.tsx`의 `routes`에 컴포넌트와 제목을 등록한다. 주요 메뉴에 노출할 항목만 `src/data/apps.ts`에 추가한다.
- 내부 이동은 `<Link to="/recruit#apply">` 또는 `navigate('/recruit#apply')`를 쓴다. 기존 홈과 소개 화면의 해시 주소는 `redirects`에서 연결한다. 없는 경로와 없는 기록은 404 화면을 쓴다.
- 검색과 분류는 `/activities?q=GPU&type=project`처럼 주소에 기록한다. 입력 중에는 `replaceState`로 현재 기록을 갱신하고 상세로 이동할 때 스크롤과 초점을 저장한다.

## API 및 공개 범위

API는 `src/lib/api.ts`로 호출한다. 계정은 `useAuth()`를 사용한다. 배포 시 Vercel의 `/api/*` 전달 규칙이 SPA 규칙보다 먼저 와야 한다.

- Work 글은 `useWork()`로 읽는다(`src/components/WorkProvider.tsx`). 서버가 4초 안에 답하지 않거나 실패하면 사본을 보여 주고, 사본에 없는 글 주소에서는 404 대신 다시 시도하는 화면을 보여 준다. 관리 API는 `src/lib/manage.ts`에 있다. 관리 링크를 숨기는 것은 편의일 뿐이고 권한은 백엔드가 요청마다 확인한다.
- 모집 서버에서 `APPLICATIONS_OPEN=false`로 설정하고 재시작하면 `GET /applications/status`가 마감을 표시하고 제출 요청도 거절한다. 기본값은 `true`다. 상태 조회가 없는 이전 서버와 연결하면 모집 상태를 단정하지 않고 기존 양식을 제공한다.
- Asahi는 공개 자료와 활동 검색 결과에서 답을 찾고 출처로 연결한다. 입력은 현재 탭의 컴포넌트 상태에만 둔다. Discord 메시지, 봇 실행 환경, 지원서, 로그인 정보는 조회하지 않는다.
- `src/data` 변경은 코드 검토와 배포를 거친다. 부원이 쓴 글을 운영진이 검토해서 공개하는 절차와 Discord 봇의 실시간 호출은 후속 작업이다.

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
