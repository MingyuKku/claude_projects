---
name: mobile-keyboard
description: 모바일·태블릿에서 입력창에 포커스가 가면 화면 배치나 스크롤이 바뀌는 UI를 만들거나 고치기 전에 읽습니다. 입력창과 고정 UI(위치와 상관없이 position fixed·sticky)나 화면 높이에 맞춘 레이아웃이 함께 있는 화면, visualViewport, iOS Safari 입력 동작(자동 확대, 입력 보조 막대), 터치에서 pointerdown으로 여는 메뉴, viewport 메타(interactive-widget)가 대상입니다. 추측 금지 원칙, 공식 문서·버그 트래커 근거, 실기기 측정 절차, 이 프로젝트에서 되돌린 방식과 현재 결정을 담고 있습니다.
---
<!-- GENERATED FILE: 직접 수정 금지. 원본은 .claude/skills/mobile-keyboard/SKILL.md 이며, 수정 후 `python ai/scripts/render_agents.py` 를 실행하세요. -->

# 모바일 가상 키보드·입력 동작 (특히 iOS Safari)

모바일에서 입력할 때 가상 키보드가 화면 배치에 주는 영향을 다루는 작업에 적용합니다. 입력 포커스에 따른 레이아웃·스크롤, 위치(상단·하단)와 상관없이 고정된 UI(`position: fixed`·`sticky`), 화면 높이에 맞춘 레이아웃, `visualViewport`, iOS Safari 고유 입력 동작(자동 확대, 입력 보조 막대 등)이 대상입니다.
이 영역은 브라우저·OS 버전마다 동작이 다르고 알려진 버그가 많아, 추측으로 고치면 다른 곳이 깨집니다(홈 키보드 대응에서 실제로 겪음: `specs/home.md` "키보드 활성 배치").

## 원칙: 추측·땜질 금지, 근거 먼저

- 동작을 바꾸기 전에 **공식 근거**를 확인하고, 근거가 없으면 구현하지 말고 사용자에게 보고합니다. "아마 iOS가 이렇게 동작할 것"이라는 가정으로 코드를 쓰지 않습니다.
- 근거의 우선순위:
  1. 공식 문서와 버그 트래커: Apple Developer 문서·포럼, WebKit(`webkit.org` 블로그, `bugs.webkit.org`, Safari 릴리스 노트), Chrome for Developers(`developer.chrome.com`), Android Developers, `web.dev`, MDN, W3C·WHATWG 명세
  2. 대기업 개발팀의 공개 사례(엔지니어링 블로그, 공개 저장소)와 플랫폼 공식 모범 사례
  3. 그 밖의 블로그·Q&A는 보조 근거로만 쓰고, 1·2로 교차 확인합니다
- 근거는 코드 주석과 스펙에 링크나 버그 번호로 남깁니다(예: `WebKit 297779`).

## 절차

1. **재현·측정**: 실기기(또는 iOS Simulator·Android Emulator)에서 `visualViewport.height`·`offsetTop`, `innerHeight`, `scrollY`, 대상 요소의 위치를 수치로 확인합니다. 데스크톱 Chromium의 모바일 에뮬레이션은 가상 키보드, iOS `visualViewport`, 입력 보조 막대를 재현하지 못하므로 **검증 근거로 쓰지 않습니다**(레이아웃 계산 확인용으로만 씁니다).
2. **근거 확인**: 측정한 동작이 플랫폼 사양인지, 알려진 버그인지 위 출처에서 확인합니다.
3. **선택지 보고**: 플랫폼이 지원하지 않는 동작이면 우회 코드를 바로 쓰지 말고, 선택지와 트레이드오프(플랫폼 기본 동작 수용, 디자인 변경, 우회의 위험)를 사용자에게 제시하고 결정을 받습니다.
4. **완료 보고**: 실기기에서 확인한 것과 확인하지 못한 것을 나눠 적습니다.

## 금지

- 출처 없는 고정값: 키보드·입력 보조 막대·주소 표시줄 높이 같은 값을 눈대중 상수로 넣지 않습니다. 웹 API로 알 수 없는 값이면 그 사실을 보고합니다.
- `visualViewport`의 `resize`·`scroll`마다 **스크롤을** 다시 맞추거나(매번 `scrollIntoView`) 셸을 `position: fixed`로 보이는 창에 따라 옮기는 방식. 사용자 스크롤과 충돌해 화면이 떨리고, iOS 26의 `offsetTop` 어긋남(WebKit 297779)에 그대로 노출됩니다. 예외는 아래 "iOS 셸 맞춤"의 안전장치를 갖춘 높이·위치 맞춤뿐입니다.
- 접근성을 해치는 강제: `user-scalable=no`, `maximum-scale=1` 같은 확대 차단.
- User-Agent 문자열로 iOS 버전을 가려 분기하기. 기능 감지(`CSS.supports`, `@supports`)를 씁니다.

## 플랫폼 사실 (근거)

- iOS Safari는 키보드가 떠도 레이아웃 뷰포트를 줄이지 않고 `visualViewport`만 줄입니다. Chrome on Android도 108부터 기본값이 같지만 `interactive-widget=resizes-content`로 페이지 자체를 줄일 수 있습니다. [Chrome for Developers: viewport resize behavior](https://developer.chrome.com/blog/viewport-resize-behavior)
- Safari는 `interactive-widget`과 VirtualKeyboard API를 지원하지 않습니다(2021년부터 미해결). [WebKit 230225](https://bugs.webkit.org/show_bug.cgi?id=230225) 단 `interactive-widget`은 Safari 27.3 beta에서 추가됐습니다(정식 출시 전, [릴리스 노트](https://developer.apple.com/documentation/safari-release-notes/safari-27_3-release-notes)).
- iOS 26에서 키보드를 열고 닫은 뒤 `visualViewport.offsetTop`이 어긋나 `fixed`·`sticky` 요소가 튀는 문제가 있습니다(시스템 구성요소 문제로 분류). [WebKit 297779](https://bugs.webkit.org/show_bug.cgi?id=297779)
- iOS는 안쪽 스크롤 영역이 더 스크롤할 게 없으면 터치 스크롤을 문서 스크롤로 넘깁니다(스크롤 체이닝, 버그가 아닌 기본 동작). 문서가 튕기는 동안에는 안쪽 스크롤이 손짓을 받지 못합니다(UIKit 버그, [WebKit 222654](https://bugs.webkit.org/show_bug.cgi?id=222654), [302754](https://bugs.webkit.org/show_bug.cgi?id=302754)에서 수정됐으나 실린 iOS 버전 미확인). [WebKit 191204](https://bugs.webkit.org/show_bug.cgi?id=191204)는 키보드가 떠 있을 때 `fixed`·`innerHeight`가 어긋나는 버그로, 체이닝의 근거가 아닙니다.

## 터치와 `pointerdown`

- 터치로 스크롤하려고 손가락만 대도 동작하지 않도록, 터치에서 무언가를 여는·이동하는 동작은 `pointerdown`이 아니라 `click`(또는 이동 거리 확인 후 `pointerup`)에서 처리합니다. 스크롤이 시작되면 브라우저가 `pointercancel`을 보내고 `click`은 발생하지 않습니다.
- Radix `DropdownMenu.Trigger`는 `pointerdown`에 열립니다(radix-ui/primitives [#1912](https://github.com/radix-ui/primitives/issues/1912), WCAG 2.5.2 포인터 취소 [#3124](https://github.com/radix-ui/primitives/issues/3124), 2.1.25 기준 미해결). `shared/ui/dropdown-menu.tsx`가 터치·펜만 `click`으로 열도록 고쳐 두었습니다. Radix를 올리면 이 우회가 여전히 필요한지 확인합니다.

## 이 프로젝트의 현재 결정

- Android: `index.html` viewport 메타에 `interactive-widget=resizes-content`.
- 셸 화면은 문서의 세로 튕김을 끄고(`html:has([data-viewport-shell])`), 문서 스크롤 구조로 바꾸는 안은 보류했습니다. 이유와 재검토 조건은 `specs/main.md` "현재 구현 범위"에 있습니다.
- iOS 셸 맞춤(2026-10-28, 챗지피티 웹 방식): Safari는 `interactive-widget`을 지원하지 않아 키보드가 레이아웃을 줄이지 않고 덮고, 입력을 보이려고 보이는 영역을 내립니다(`offsetTop`). 그래서 키보드가 열린 동안 셸을 `visualViewport.height`로 줄이고 내린 만큼(`offsetTop`) `relative` + `top`으로 따라 내립니다(`shared/lib/use-keyboard-viewport`, `widgets/app-shell/model/use-keyboard-aware-shell`). 셸이 보이는 영역을 그대로 채우므로 Android처럼 본문이 줄고, 키보드 위·아래로 빈 여백이 보이지 않으며, 입력창이 키보드에 가리지 않습니다.
  - 안전장치(챗지피티 웹 chatgpt.com 배포 번들에서 확인): 키보드 열림(입력 포커스) 중에만, `visualViewport.scale === 1`(핀치 확대 아님)일 때만 켜고, `offsetTop`을 `0~gap`(레이아웃 높이 − 보이는 높이)으로 제한해 WebKit 297779의 어긋난 값이 화면을 밀지 않게 합니다. 판단은 UA가 아니라 gap(> 1px)으로 하므로 Android(resizes-content로 gap 0)에는 적용되지 않습니다.
  - `transform`은 `fixed` 자식의 기준을 바꾸므로 쓰지 않습니다. 스크롤 위치는 건드리지 않고, 셸이 줄어든 직후 한 번만 `[data-keyboard-anchor]`를 다시 보이게 합니다.
  - 바깥 끌기 막기: 맞춘 동안 사용자가 셸 바깥(키보드 뒤 영역)을 터치로 끌면 보이는 영역이 움직여 빈 영역이 드러납니다. 비패시브 `touchmove`에서 그 방향으로 스크롤할 수 있는 조상이 없으면 `preventDefault`합니다(`shared/lib/use-prevent-viewport-pan`). 안쪽 스크롤 영역이 끝에 닿아 문서로 넘어가는 경우도 같이 막습니다. Radix Dialog·Sheet가 쓰는 react-remove-scroll과 같은 방식이고, 두 손가락(확대)과 가로 이동은 막지 않습니다.
  - 키보드 뒤 칠하기: 셸을 따라 맞추기 전 한두 프레임이나 막지 못한 끌기로 셸 아래가 드러나도 흰 문서 배경이 보이지 않게, 셸 바로 아래에 `max(6rem, gap − pan)` 높이의 배경 블록을 둡니다(챗지피티 웹 `keyboardGapPaint`). 색은 화면이 `keyboardGapClassName`으로 넘기며(기본 `bg-background`), 셸 배경에도 같이 깔아 이음매가 없게 합니다. 블록과 이어져야 하므로 세로로 변하지 않는 배경(단색·가로 그라데이션)만 씁니다.
  - 본문 아래 끝 흐리기: iOS 26은 보이는 영역 아래에 반투명한 주소·입력 보조 막대를 띄우고, 그 뒤로 셸 아래 블록이 비칩니다. 본문을 스크롤하면 내용이 보이는 영역 아래 끝에서 잘린 듯 끊겨 보이므로, 맞춘 동안 `<main>` 아래를 `mask-image`로 흐리게 합니다. 흐리는 길이와 앵커 아래 여백(앵커의 scroll-margin-bottom 또는 앵커 안쪽 아래 패딩)은 셸이 정하는 `--keyboard-anchor-gap`(1rem) 하나를 같이 써서, 스크롤하지 않은 상태의 입력 영역은 흐려지지 않습니다. 홈은 키보드가 열린 동안 입력창을 `sticky; bottom: var(--keyboard-anchor-gap)`으로 본문 아래에 고정하므로 본문을 스크롤해도 입력창은 흐려지지 않습니다. 막대 높이는 웹 API로 알 수 없어 셸을 막대 뒤까지 늘리지 않습니다.
  - 근거 수준: 플랫폼 사실(위 "플랫폼 사실")은 공식 근거이고, 맞춤 방식은 대기업 서비스의 공개 배포 코드(2순위 근거)입니다. iOS 실기기 확인 결과를 `specs/home.md`에 남깁니다.
- 키보드 열림 감지와 열림 배치: `AppShell`의 `isKeyboardAware`(`data-keyboard`) + 본문 CSS(`in-data-[keyboard=open]:`). 기본값은 꺼짐이고, 켜야 열림 감지와 아래 "iOS 셸 맞춤"이 동작합니다. 셸을 두는 단위로 켜지므로, 레이아웃이 셸을 두는 화면(예: 고객센터 전체가 `AuthenticatedLayout` 하나를 씀)에서 켜면 같은 레이아웃의 다른 화면도 함께 바뀝니다. 입력창이 아래에 붙는 화면을 만들 때는 켤지와 영향받는 화면을 정리해 사용자에게 확인받고, 켠 곳은 `isKeyboardAware`로 검색해 확인합니다. iOS에서 `innerHeight` 변화로 배치를 나누는 방식은 스크롤 중 판정이 바뀌어 화면이 덜컹거려 되돌렸습니다. 높이가 줄지 않는 iOS에서 아래 붙이기로 헤더와 제목 사이가 벌어지던 문제는 위 "iOS 셸 맞춤"으로 다룹니다.
- 키보드 위 입력 보조 막대·주소 표시는 iOS에서 `visualViewport` 바깥이지만 레이아웃 뷰포트 안을 덮습니다. iOS의 `innerHeight`는 주소창 상태에 따라 같은 화면에서도 매번 달라지므로(실측 487·543·641) 이 높이를 재서 레이아웃을 보정하는 방식은 쓰지 않습니다(홈에서 시도 후 효과가 없어 되돌림). 홈에서 이 막대가 버튼 줄을 가리는 문제는 미해결로 남겨 두었습니다(`specs/home.md`).
- 키보드가 열리는 순간 한 번만 `[data-keyboard-anchor]`를 `scrollIntoView({ block: "end" })`로 보이게 하고 여백은 `scroll-mb-(--keyboard-anchor-gap)`(셸이 정하는 변수)으로 줍니다. 홈은 입력창이 sticky라 입력창 대신 본문 컨테이너를 앵커로 두고 그 아래 패딩을 같은 변수로 줍니다(`scrollIntoView`는 대상의 `getBoundingClientRect()` 위치를 기준으로 하므로 sticky로 붙어 있는 입력창을 앵커로 두면 본문이 끝까지 스크롤되지 않음, [CSSOM View](https://drafts.csswg.org/cssom-view/) "determine the scroll-into-view position")(iOS는 포커스한 입력의 커서까지만 스크롤해 아래 버튼 줄이 가려짐). `scroll-margin`이 `scrollIntoView`에 적용되는 것은 CSSOM View·CSS Scroll Snap 표준입니다. [MDN scroll-margin-bottom](https://developer.mozilla.org/en-US/docs/Web/CSS/scroll-margin-bottom)
- iOS 입력 자동 확대 방지: 입력 글자를 iOS에서만 16px로(`shared/components/text-field/styles.ts`). **공식 근거 없음**: Apple·WebKit 공식 문서에서 16px 기준을 찾지 못했고(2026-10 조사), 실기기 동작(14px에서 확대 발생, 16px 적용 후 사라짐)과 [CSS-Tricks](https://css-tricks.com/16px-or-larger-text-prevents-ios-form-zoom/)(2021, 출처 없는 관찰) 같은 개발 자료에 의존합니다. 확대 차단(`maximum-scale`·`user-scalable=no`)은 접근성 때문에 쓰지 않습니다. WebKit이 기준을 바꾸면 깨질 수 있으니 iOS 업데이트 후 확대가 다시 생기는지 확인합니다.
- `interactive-widget=resizes-content`(`index.html`): 값의 의미는 [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/meta/name/viewport)과 [Chrome for Developers](https://developer.chrome.com/blog/viewport-resize-behavior)에서 확인했습니다. Chrome for Android 108+, Firefox for Android 132+가 지원하고 Safari는 지원하지 않습니다([WebKit 230225](https://bugs.webkit.org/show_bug.cgi?id=230225)). Safari 27.3 beta가 지원을 추가해, 정식 출시되면 코드 변경 없이 iOS에도 적용되어 키보드가 페이지를 줄이고 "iOS 셸 맞춤"은 gap이 0이 되어 꺼집니다. 그때 홈·고객센터 입력창이 키보드에 가리지 않는지 iOS에서 다시 확인합니다.
