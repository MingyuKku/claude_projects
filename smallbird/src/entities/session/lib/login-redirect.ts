import { ROUTES } from "@/shared/config";

const REDIRECT_PARAM = "redirect";

// 주소에서 읽은 값을 같은 출처의 경로로만 풀기 위한 기준. 실제 출처와 무관하게 비교에만 씀.
const SAME_ORIGIN_BASE = "http://bigbird.invalid";

/**
 * 로그인 뒤 돌아갈 수 있는 앱 안 주소면 정규화해 돌려주고, 아니면 null.
 * 주소창에서 누구나 바꿀 수 있는 값이라 다른 사이트(`//host`, `https:`, `javascript:`)로 보내지 않게 함.
 */
function toReturnHref(target: string): string | null {
  if (!target.startsWith("/")) return null;
  const url = new URL(target, SAME_ORIGIN_BASE);
  if (url.origin !== SAME_ORIGIN_BASE) return null;
  // `/.//host`는 정규화하면 `//host`가 되고, React Router는 이를 외부 주소로 보고 문서째 이동함.
  if (url.pathname.startsWith("//")) return null;
  if (url.pathname === ROUTES.main) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

/** 로그인 화면 주소. 로그인 뒤 `target`으로 돌아오도록 쿼리에 실음(홈이면 싣지 않음). */
export function buildLoginHref(target: string): string {
  const returnHref = toReturnHref(target);
  if (!returnHref) return ROUTES.login;
  return `${ROUTES.login}?${new URLSearchParams({ [REDIRECT_PARAM]: returnHref })}`;
}

/** 로그인 화면 쿼리에서 로그인 뒤 갈 곳을 읽음. 없거나 앱 밖 주소면 홈. */
export function readLoginRedirect(search: string): string {
  const target = new URLSearchParams(search).get(REDIRECT_PARAM);
  const returnHref = target ? toReturnHref(target) : null;
  return returnHref ?? ROUTES.main;
}
