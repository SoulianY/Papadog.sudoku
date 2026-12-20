# 파파독 게임 작업 지침

- 사용자에게 하는 모든 답변·질문·중간 보고는 한국어로 쓴다.
- `README.md`가 게임별 규칙·구조·데이터의 기준이다. 기능을 바꾸면 README도 같이 고친다.
- 정적 PWA(빌드 없음, ES 모듈). `main`에 푸시하면 GitHub Pages(https://souliany.github.io/Papadog.sudoku/)에 배포된다. 배포 뒤 `curl "...?v=$RANDOM"`으로 반영을 확인하고, Playwright로 실제 사이트를 열어 오류가 없는지 본다.

## 확인 방법

- 테스트: `npm test`(게임 규칙·친구 기록), `npm run test:rules`(Firestore 규칙, 에뮬레이터).
- 화면: Playwright(`/opt/node22/lib/node_modules/playwright`)로 'iPhone 13'과 'Galaxy S9+'를 둘 다 보고, 캡처 PNG를 직접 열어 확인한다.
  로컬 서버는 저장소 상위 경로를 `/Papadog.sudoku/`로 서빙한다(예: 빈 폴더에 `Papadog.sudoku` 심볼릭 링크 → `python3 -m http.server 8124`).
- 이 환경에서는 gstatic(Firebase SDK)·jsdelivr·Google Fonts가 막혀 있다. 친구 기능 e2e는 SDK 요청을 `node_modules/firebase/`로 돌리고
  `friends/firebase-config.js`를 에뮬레이터 설정으로 바꿔 `friends/`에서 `firebase emulators:exec --only firestore,auth`로 돌린다.
- 아이폰 동작은 WebKit이 없어 실기기 확인을 사용자에게 부탁한다.
- 같이 하는 온라인 게임(오이 다섯 개 `oi/`, 길막기 `gilmak/`, 공용 `online/`)은 `npm run test:oi`, `npm run test:gm`(에뮬레이터 + 여러 브라우저)으로 확인한다. 이 게임들은 친구 전적·포디움에 넣지 않는다(사용자 결정).

## 친구 전적 · Firebase

- Firebase 프로젝트 foodfighter-3e0ec(푸드파이터 앱과 공유), 익명 로그인. 실제 DB에는 테스트 데이터를 쓰지 않는다(확인은 읽기만, 익명 계정은 바로 지움).
- 규칙 원본은 `friends/firestore.rules`의 `papadog-start`~`papadog-end` 블록. 바꾸면 SoulianY/FoodFighter 저장소(`add_repo`로 붙임)의
  `firestore.rules`에 그대로 넣고 `rules-test/papadog.test.js`를 맞춘 뒤 기본 브랜치(`ccr-9521b46d-nb2fqa`)에 푸시한다.
  GitHub Actions `deploy.yml`이 규칙 테스트 후 게시한다(`gh api repos/SoulianY/FoodFighter/commits/<sha>/check-runs`로 확인). 사용자에게 콘솔 게시를 부탁하지 않는다.
  게임 코드는 규칙 게시를 확인한 뒤 배포한다.
- 관리자 코드 `6MHDSL`(`friends/src/friendship.js`의 `ADMIN_CODE`)은 모두와 자동 친구. 첫 방문 때 무작위 이름으로 코드가 자동 발급된다. 친구 삭제 기능은 없다.

## 새 게임을 넣을 때

허브 카드(`index.html`), `friends/src/records.js`의 `GAMES`·`myStats`와 테스트, 시작 화면 `<papadog-podium>`, `<head>`의 `../ios-tap.js`,
CSS 끝의 `html { touch-action: manipulation; }`, README 표와 섹션. 판을 추가할 때는 기존 단계 번호(진행 기록 키)가 바뀌지 않게 한다.

## 디자인

- 화면을 만들거나 다듬을 때는 저장소의 `frontend-design` 스킬(`.claude/skills/frontend-design/`, anthropics/skills에서 가져옴)을 쓴다.
- 게임을 만들 때(타이틀·로비·인게임 HUD·결과창 등 게임 화면)는 `mobile-game-ui-designer` 스킬(`.claude/skills/mobile-game-ui-designer/`, 사용자 제공)을 쓴다.

## 사용자가 고친 것에서 얻은 원칙

- 디자인은 깔끔하고 세련되게: 흰/옅은 바탕, 얇은 선, 글꼴 하나, 장식은 빼고 퍼즐이 주인공. 주제 소품(무늬·질감·전통 장식)을 쌓지 않는다.
- "옅은"은 바탕에만 적용한다. 퍼즐 판의 구분 색(영역 등)은 한눈에 갈리도록 선명하게 한다.
- 디자인을 새로 하거나 크게 바꿀 때는 서로 다른 시안 여러 개를 캡처로 보여 주고, 사용자가 고른 뒤 적용한다.
- 요청받은 기능만 넣는다. 삭제 같은 부가 기능을 먼저 만들지 않는다.
- 사용자가 손으로 하던 일(규칙 게시 등)은 자동화하고 직접 한다.
- 플랫폼 우회(아이폰 확대 등)는 한 가지 설정으로 끝났다고 보지 말고, 알려진 빈틈까지 막는다.
- 사용자가 시안 이미지를 주면 시안이 기준이다. 내 화면을 다듬는 식이 아니라 시안과 나란히 놓고 맞추며, 시안의 요소를 빼거나 바꿀 때는 먼저 묻는다.
- 여러 에이전트로 단계를 돌리는 큰 작업(개발·검수·테스트 등)은 새 세션을 만들어 진행하고, 하위 에이전트는 이어 쓰지 말고 단계마다 새로 띄운다.
