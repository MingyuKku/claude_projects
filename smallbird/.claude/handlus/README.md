# Handlus로 화면 확인 (로컬 시범운영)

> 로컬 전용 폴더다. `.git/info/exclude`에 `.claude/handlus`가 있어 커밋·push 대상이 아니다. 원본은 메인 폴더에 있고, 메인 `.git/info/wt-links`에 등록돼 있어 `scripts/wt.sh`가 워크트리에 링크한다. `CLAUDE.local.md`가 Handlus를 쓰기 전에 이 문서를 읽으라고 가리킨다.

2026-12-10부터 1~2주 로컬 시범운영 중이다. 팀 규칙이 아니라서 레포에 커밋하지 않는다. 근거는 실측 비교 보고서(https://claude.ai/artifact/PXz79AUvXKkZHor7raHNaY)다.

- 일반 UI 확인(열기·구조 읽기·스크린샷·클릭 흐름)에서 Playwright보다 토큰이 20~40% 적었다. 구조 읽기는 감싸는 요소를 빼고, 스크린샷은 1024px로 줄여 보내고, 클릭 응답에 바뀐 내용이 함께 온다.
- design-qa는 정확도가 같고 측정 단계 차이가 전체의 5% 안팎이라 Playwright를 유지한다.
- MCP는 이 레포 local 범위로 등록돼 있다. local 범위는 메인 폴더 경로 기준이라 모든 워크트리에서 보이고, 다른 레포에서는 보이지 않는다.

## 어느 도구로 확인하나

| 확인할 것 | 도구 | 이유 |
|---|---|---|
| 구현한 기능을 눌러 보는 동작 확인(클릭 흐름·폼·다이얼로그) | Handlus | 동작마다 바뀐 내용만 돌려줘서 화면을 다시 읽을 일이 줄어든다 |
| 로그인이 필요한 화면 | Handlus | 확장이 붙은 Chrome 프로필의 로그인 상태를 쓴다. 로그인 부탁이나 `page.route` 가짜 응답이 필요 없다 |
| 실제 Mac Safari·Whale·Firefox | Handlus | Playwright WebKit은 실제 Safari와 다르게 그린다(Safari용 Handlus는 아직 확인 안 함) |
| 폭별(반응형) 확인 360·768·1440 | Playwright | Handlus는 크기 설정이 이동·JS 실행 뒤 풀린다 |
| 작은 글자, 1~2px 단위 | Playwright | Handlus 스크린샷은 1024px로 줄어 세밀한 부분이 뭉개진다 |
| design-qa, e2e | Playwright | 일괄 실행·파일 출력·깨끗한 프로필이 필요하다 |

한 작업에 둘 다 필요하면(동작은 Handlus, 폭별 배치는 Playwright) 나눠서 쓴다.

## 시작 전

- dev 서버는 사용자 것을 재사용한다. 5173이 떠 있어도 이 폴더 서버인지 `lsof -a -p <PID> -d cwd`로 확인한다.
- 브라우저가 여럿이면 `chrome_list_browsers` → `chrome_select_browser`로 stage 테스트 계정이 로그인된 측정 전용 프로필을 고른다.
- 로그인 화면이나 다른 계정이 보이면 로그인하지 말고 사용자에게 어느 브라우저에 로그인돼 있는지 묻는다.
- 사용자 준비(확인 안 됐으면 처음 한 번 안내): 저장된 비밀번호·다른 서비스 로그인이 없는 측정 전용 Chrome 프로필, 확장 팝업의 「강제 포커스」 켜기.

## 호출을 줄이는 패턴

1. `chrome_navigate`로 연다. tabId를 생략하면 이후 10분 동안 같은 에이전트 탭이 쓰인다. 새 탭을 계속 열지 않는다.
2. `chrome_read_page`로 구조를 읽는다. 누를 곳만 필요하면 `filter: "interactive"`를 쓰고, 일부만 다시 볼 때는 `refId`로 그 아래만 읽는다.
3. 여러 동작은 `chrome_do_steps` 한 번에 묶는다. 최대 10단계이고 click·fill·key·wait·navigate·scroll·dialog만 들어간다(크기 조절·JS·캡처는 안 됨).
4. 응답의 "바뀐 내용"으로 결과를 판단한다. 거기서 확인되면 화면을 다시 읽거나 캡처하지 않는다.
5. 스크린샷은 배치·겹침처럼 눈으로 봐야 할 때만 찍는다. 보기만 할 때는 `savePng: false`로 파일을 남기지 않는다(기본은 ~/Downloads에 저장). `fullPage`·`selector`는 탭이 앞에 있어야 한다.
6. 콘솔 에러는 `chrome_more_tools`의 `chrome_console`로 본다.
7. 끝나면 `chrome_done`을 부른다.

## 함정과 원인

| 현상 | 원인 · 대응 |
|---|---|
| 앱 로딩이 끝나지 않는다 | 에이전트 탭이 뒤에 열려서 Chrome이 화면 갱신·타이머를 멈춘다. `chrome_switch_tab`으로 앞으로 가져오거나 「강제 포커스」를 켠다 |
| 화면 크기 설정이 풀린다 | 크기 설정이 디버거 연결로 걸려 있어 이동·JS 실행 뒤 사라진다. 폭별 확인은 Playwright로 한다 |
| 크기를 바꾼 직후 읽은 값이 이전 레이아웃이다 | React가 크기 변화를 비동기로 다시 그린다. 잠깐 기다린 뒤 읽는다 |
| `chrome_javascript` 결과가 잘린다 | 확장이 배열 200개·객체 키 200개·문자열 1만 자·깊이 6에서 자른다. 도구로 바꿀 수 있는 건 전체 바이트 한도(maxOutputBytes)뿐이다. 값을 많이 꺼내는 데 쓰지 않는다 |
| 값이 `[BLOCKED]`로 가려진다 | `=`와 `&`(또는 `;`)가 함께 든 문자열, 20자 넘는 Base64 모양, 32자 넘는 16진수를 쿼리·쿠키로 보고 가린다 |
| 페이지가 시작한 두 번째 다운로드부터 막힌다 | Chrome이 사용자 클릭 없는 연속 다운로드를 차단한다 |
| 요소 캡처가 창 높이에서 잘린다 | 요소 캡처는 보이는 영역만 찍는다. 화면 밖까지 필요하면 `fullPage` |
| 캡처에 비밀번호가 찍힌다 | 실제 프로필의 자동 완성 값이 화면에 있다. 「비밀번호 보기」를 누르지 않고, 측정 전용 프로필을 쓴다 |
| 입력칸 배경이 #E8F0FE로 보인다 | Chrome 자동 완성 색이다. 구현 문제로 판단하지 않는다 |

## 막히면

연결 끊김, 다른 계정 로그인, 위 함정 때문에 진행이 안 되면 Playwright로 확인을 끝낸다. 보고에 "Handlus에서 어디서 막혀 Playwright로 넘어감"을 한 줄 남긴다.

## 시범운영 기록

Handlus로 확인한 작업이 끝나면 이 폴더의 `trial-log.md` 표에 한 줄 추가한다. 1~2주 뒤 이 로그로 팀 규칙화를 판단한다. 판단 기준: 로그인 부탁을 피한 횟수, 함정에 걸린 횟수, Playwright로 넘어간 횟수, 주간 호출 수(무료 주 1,500회).

팀 규칙으로 올리게 되면 이 문서를 레포 `.claude/skills/handlus/SKILL.md`로 옮기고(name·description 머리말 추가, 로그 파일은 빼고) `python ai/scripts/render_agents.py`를 실행한다.
