---
paths:
  - "src/app/**/*.{ts,tsx}"
  - "src/pages/**/*.tsx"
  - "src/shared/config/**/*.ts"
---

# 라우팅 (React Router · FSD)

React Router는 **data mode**(`createBrowserRouter` + `RouterProvider`)로 `app` 레이어에서만 구성합니다. framework mode는 `routes/` 파일 규약과 loader 중심 구조를 강제해 FSD의 `pages`/슬라이스 경계와 충돌하므로 쓰지 않습니다. 버전별 API는 `node_modules/react-router/docs/`를 기준으로 합니다.

## 구조

- `src/app/router/routes.tsx`: 라우트 **선언만** 둡니다. 화면은 `lazy: () => import('@/pages/...')`로 가져오므로 페이지별로 번들이 나뉩니다. 페이지는 항상 Public API(`index.ts`)로 임포트합니다.
- `src/pages/{name}`: 라우트 하나가 보여줄 화면입니다. 다른 페이지를 임포트하지 않습니다(린트가 막습니다). 공유가 필요하면 `widgets`/`features`로 내립니다.
- `src/app/layouts`, `src/app/providers`: 루트 레이아웃, 에러 바운더리, SWR 같은 전역 설정.
- **경로 상수는 `src/shared/config/routes.ts`의 `ROUTES`에 둡니다.** `features`/`widgets`가 링크를 만들 때 `app`을 임포트할 수 없기 때문입니다. 경로 문자열을 코드에 직접 쓰지 않습니다.

## 데이터

서버 데이터는 route `loader`/`action`이 아니라 각 슬라이스의 SWR 훅이 가져옵니다. 데이터의 소유자를 `entities`/`features` 한 곳으로 두고 캐시를 SWR 하나로 통일하기 위해서입니다. `loader`는 리다이렉트나 **화면 진입 여부를 정하는 값(세션)을 화면에 넘기는 용도**에만 씁니다. 리다이렉트 판단에 서버 데이터가 필요하면 loader가 슬라이스의 fetcher로 읽되, 화면 캐시를 둘로 만들지 않게 읽은 값은 SWR 캐시로 넘깁니다. 예외로, 주소로 들어오면 서버에 새로 만들고 바로 그 화면으로 보내는 진입 라우트(캠페인 등록 `?type=`)는 loader가 만들고 리다이렉트합니다. 렌더 뒤 effect로 만들면 그동안 빈 화면이 보이고 떠난 뒤에도 끌려오기 때문이며, 이런 loader는 다시 돌면 하나가 더 생기므로 `shouldRevalidate`로 막습니다. URL 상태(페이지, 검색어, 탭)는 `useSearchParams`입니다.

## 인증·권한 가드

- 화면 진입 확인(`GET /v3/sec` + `X-Path`)은 레이아웃 라우트의 **middleware**(`src/app/router/session-middleware.ts`)가 화면을 그리기 전에 합니다. 로그인 안 됨(401)은 들어오려던 주소를 실어 로그인으로 보내고(`throw redirect(buildLoginHref(...))`, `specs/auth/login.md` "로그인 뒤 복귀"), 권한 없음(403·`result: false`)은 지금 화면에 머물거나(첫 진입이면 홈) 토스트로 알리고, 그 밖의 실패는 throw해 라우트 에러 화면으로 보냅니다. 컴포넌트에서 렌더 후 `<Navigate>`로 돌려보내는 가드는 쓰지 않습니다.
- `loader`가 아니라 middleware인 이유: 레이아웃 `loader`는 자기 경로가 바뀔 때만 다시 실행되어 같은 레이아웃 안의 하위 이동에서 새 경로를 확인하지 못합니다. 클라이언트 middleware는 모든 이동마다 실행됩니다.
- 진입 확인 결과는 데이터 캐시(SWR)에 두지 않습니다. 권한은 서버에서 바뀌고, 캐시된 거부 결과가 다음 진입에 읽히기 때문입니다. 같은 라우트 패턴 안의 이동(탭·필터·문의 선택)만 직전 허용 결과를 재사용합니다.
- 확인된 세션은 레이아웃 `loader`가 넘기고 레이아웃이 `<Outlet context>`로 화면에 내립니다. 화면은 `useOutletContext<SessionViewModel>()`로 받고 세션을 다시 요청하지 않습니다.
- 로그인이 선택인 화면(홈 등)은 `loader`가 확인을 기다리지 않고 Promise로 넘겨 화면을 먼저 그리고, 셸만 결과에 따라 바꿉니다.
- 보호 화면 묶음 안에서 일부 화면만 비로그인을 받아야 하면(마이페이지 구독) middleware의 `GUEST_ALLOWED_PATHS`에 넣습니다. 비로그인이면 401을 로그인으로 보내지 않고 세션을 `null`로 넘기며, 화면은 `useOutletContext<SessionViewModel | null>()`로 받아 로그인 전용 API를 부르지 않습니다. 로그인한 사용자는 다른 보호 화면과 같은 확인(권한·Sub ID 차단)을 받습니다.
- 서버가 발급한 token으로 여는 공개 화면(인플루언서 앱 "가이드보기"의 포스팅 가이드 미리보기 `?token=`)은 middleware가 경로와 값 있는 `token`을 보고 세션 확인 없이 세션을 `null`로 넘깁니다. 로그인 여부와 관계없이 화면은 그 token으로 공개 API만 부르고, token이 없으면 다른 보호 화면과 같이 확인합니다.
- 새 보호 화면은 `routes.tsx`의 `requireSessionRoute`로 묶습니다.

## 에러·404

루트 라우트의 `ErrorBoundary`가 라우트 에러를 처리하고, 알 수 없는 경로는 `path: '*'` 라우트가 `not-found` 페이지로 보냅니다. 독립적으로 실패할 수 있는 위젯에는 지역 바운더리를 따로 둡니다(`error-handling.md`).

## 테스트

`routes`를 `createMemoryRouter(routes, { initialEntries })`에 넣어 경로별 렌더링을 검증합니다 (`src/app/router/routes.test.tsx` 참고).
