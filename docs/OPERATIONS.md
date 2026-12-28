# 운영 화면

운영진은 로그인 후 Account → Operations(`/ops`)에서 확인한다. 기존 회원 ID를 서버의 `OPS_ADMIN_IDS`에 등록해야 링크가 나타난다. 개발과 운영의 회원 ID는 별개다. 이 설정은 [백엔드 운영 절차](https://github.com/semicollon-club/new_backend/blob/main/docs/OPERATIONS.md)를 따른다. FE에는 봇 토큰, 모델 주소, 웹훅 주소를 넣지 않는다.

- 웹 API는 기존 세션으로 매 요청을 검사한다. 운영 권한이 없거나 이전 API를 쓰는 경우 계정 화면은 그대로 사용할 수 있다.
- 서버 현황은 분 단위로 갱신한다. 수집이 멈추거나 기록이 없으면 현재 상태로 표시하지 않는다. 시간은 한국 시간이다. 그래프는 최근 1시간을 나타낸다.
- 서버에서 실제 관측된 백엔드 버전과 GitHub에 기록된 운영 배포 검사는 별개다. 배포 기록은 화면을 열거나 Refresh를 누를 때 갱신하며 GitHub 응답에는 캐시가 적용된다. 실패한 배포 검사가 있으면 해당 링크에서 실행 로그를 확인한다.
- Asahi queries는 백엔드의 고정 명령을 직접 호출한다. `/health`, `/deploy status`, `/ci fe 57`, `/ci be 7`, `/release`를 지원한다. 일반 회원의 `/asahi`와 별개다. 모델이나 Discord에 요청을 전송하지 않는다.
- 저장소 Actions secret `OPS_DISCORD_WEBHOOK`은 선택 사항이다. 기본 브랜치에 워크플로가 반영된 뒤 CI·Vercel 경로 검사 실패와 main·production 경로 검사 성공을 전달한다. 시크릿이 없으면 발송하지 않는다.

`npm run lint`, `npm test`, `npm run build`와 기존 브라우저 CI에서 검증한다. `tests/browser/operations.spec.cjs`만 합성 계정과 응답을 사용해 권한 회수, 오래된 샘플, 복사 오류 및 모바일 화면을 검증한다.
