# 로컬 작업 메모 (gitignored)

## iOS 실기기 최소 재현 테스트

- iPhone 실기기에서만 나는 문제(hover 고정, 상단 바 틴트, 가상 키보드, 터치 → mouse 호환 이벤트 등)는 추측하거나 에뮬레이션으로 판단하지 않고 `.claude/device-test/README.md` 절차로 확인한다.
- 위치: `.claude/device-test/` (`proxy.py`, `pages/_template.html`, `examples/app-toast.html`). 로컬 전용이라 커밋하지 않는다.
- 전제: USB·Web Inspector·폰 앱 설치 없이, 같은 Wi-Fi의 폰 Safari로 접속한다. 콘솔·네트워크가 필요하면 주소에 `?eruda=1`.
- 5173 dev 서버는 재사용하고 끄지 않는다. 내가 띄운 프록시는 PID 파일로만 종료한다.

## Handlus 시범운영 (2026-12-10~, 팀 규칙화 전 로컬 시험)

근거는 메모리 `handlus-evaluation`과 보고서 https://claude.ai/artifact/PXz79AUvXKkZHor7raHNaY. MCP는 이 레포 local 범위로 등록돼 있어 모든 워크트리에서 보인다.

- **Handlus 먼저**: 구현한 기능을 눌러 보는 동작 확인(클릭 흐름·폼·다이얼로그), 로그인이 필요한 화면, 실제 Mac Safari 확인. 로그인 부탁이나 `page.route` 가짜 응답 대신 확장이 붙은 Chrome 프로필의 로그인 상태를 쓴다.
- **Playwright 유지**: 폭별(반응형) 확인, 작은 글자·1~2px 확인, design-qa, e2e. Handlus는 크기 설정이 이동·JS 실행 뒤 풀리고 스크린샷을 1024px로 줄여 보낸다.
- **Handlus 함정**:
  - 뒤 탭에서는 앱 로딩이 멈춘다. 로딩이 안 끝나면 `chrome_switch_tab`으로 앞으로 가져온다.
  - `chrome_javascript` 결과는 배열 200개·문자열 1만 자에서 잘리고, `=`와 `&`가 든 문자열은 `[BLOCKED]`로 가려진다. 값을 많이 꺼내는 데 쓰지 않는다.
  - 「비밀번호 보기」를 누르지 않는다. 자동 완성된 비밀번호가 캡처에 찍힌다.
  - 끝나면 `chrome_done`.
- **막히면**: 연결 끊김, 다른 계정 로그인, 위 함정으로 진행이 안 되면 Playwright로 확인을 끝내고, 보고에 어디서 막혔는지 한 줄 남긴다.
- **기록**: Handlus로 확인한 작업이 끝나면 메모리 `handlus-evaluation`의 "시범운영 로그"에 한 줄 추가한다(날짜 · 작업 · 로그인 부탁을 피했는지 · 걸린 함정 · Handlus 호출 수 · Playwright로 넘어갔는지). 1~2주 뒤 이 로그로 팀 규칙화를 판단한다.
