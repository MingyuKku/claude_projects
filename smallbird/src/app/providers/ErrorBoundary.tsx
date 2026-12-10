import { useEffect, useRef } from "react";
import {
  isRouteErrorResponse,
  Link,
  matchPath,
  useLocation,
  useNavigate,
  useRouteError,
} from "react-router";

import { getCampaignProgressPath, parseCampaignIdx } from "@/entities/campaign";
import { NotFoundPage } from "@/pages/not-found";
import {
  isSubscriptionRequiredError,
  useSubscriptionRequiredStore,
} from "@/shared/api";
import { ROUTES } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { NotFoundError } from "@/shared/lib";

import {
  reloadForStaleChunk,
  shouldReloadForStaleChunk,
} from "./stale-chunk-reload";

// 돌아갈 앱 안 이전 화면이 있는지. 첫 기록이 replace돼 key가 바뀐 경우도 라우터가 적은 history.state.idx(첫 기록 0)로 가려냄.
// 메모리 라우터(테스트)에는 이 값이 없어 key만 봄.
function hasPreviousEntry(key: string) {
  if (key === "default") return false;
  const idx: unknown = window.history.state?.idx;
  return typeof idx !== "number" || idx > 0;
}

// 이전 화면이 없어 대체 화면으로 보냈다는 표시. 대체 화면도 같은 오류로 실패하면 더 돌아가지 않고 오류 화면을 보임.
const ENTRY_FALLBACK_STATE = { isSubscriptionFallback: true };

function isEntryFallback(state: unknown) {
  return (
    typeof state === "object" &&
    state !== null &&
    "isSubscriptionFallback" in state &&
    state.isSubscriptionFallback === true
  );
}

// 주소로 바로 들어와 돌아갈 이전 화면이 없을 때: 캠페인 진행 단계면 기본 정보, 그 밖에는 홈.
function getEntryFallbackPath(pathname: string) {
  const match = matchPath(ROUTES.campaignProgress, pathname);
  const campaignIdx = parseCampaignIdx(match?.params.campaignIdx);
  if (campaignIdx === null || !match?.params.step) return ROUTES.main;
  return getCampaignProgressPath(campaignIdx);
}

// 라우트 단위 전역 에러 화면. 사용자에게는 다음 행동(재시도)을 보여주고, 원인은 콘솔에 남긴다.
// 독립적으로 실패할 수 있는 위젯에는 지역 바운더리를 따로 둔다 (.claude/rules/error-handling.md).
export function RouteErrorBoundary() {
  const { t } = useTranslation();
  const error = useRouteError();
  const location = useLocation();
  const navigate = useNavigate();
  const leftBecauseOf = useRef<unknown>(null);
  // 대체 화면에서도 실패한 경우는 떠나지 않고 일반 오류 화면을 보임.
  const shouldLeave =
    isSubscriptionRequiredError(error) && !isEntryFallback(location.state);
  // 배포 전에 연 탭이 사라진 화면 코드를 요청해 실패한 경우. 주소는 이미 이동하려던 화면이라 새로고침하면 그 화면이 열림.
  const isReloading = shouldReloadForStaleChunk(error);

  // 렌더는 순수해야 하므로(StrictMode에서 두 번 실행됨) 로그와 새로고침은 커밋 뒤에 한다.
  useEffect(() => {
    console.error(error);
    if (isReloading) reloadForStaleChunk();
  }, [error, isReloading]);

  // 구독이 필요해 화면을 못 그리면 오류 화면(배경이 빔) 대신 이전 화면으로 돌아가고, 그 화면의 RootLayout이 공통 안내를 띄움.
  // 개발 모드(StrictMode)에서 effect가 두 번 돌아도 같은 오류로는 이동을 한 번만 함.
  useEffect(() => {
    if (!shouldLeave || leftBecauseOf.current === error) return;
    leftBecauseOf.current = error;
    useSubscriptionRequiredStore.getState().open();
    if (!hasPreviousEntry(location.key)) {
      void navigate(getEntryFallbackPath(location.pathname), {
        replace: true,
        state: ENTRY_FALLBACK_STATE,
      });
    } else {
      void navigate(-1);
    }
  }, [shouldLeave, error, location, navigate]);

  if (isReloading || shouldLeave) return null;

  // 화면이 없는 대상을 열었다는 오류는 알 수 없는 경로와 같은 화면으로 보냄.
  const isNotFound =
    error instanceof NotFoundError ||
    (isRouteErrorResponse(error) && error.status === 404);
  if (isNotFound) return <NotFoundPage />;

  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : t("error.unexpected");

  return (
    <main role="alert" className="p-8">
      <h1 className="text-xl font-semibold">{t("error.title")}</h1>
      <p className="mt-2 text-sm text-neutral-600">{message}</p>
      {/* 다시 시도는 같은 요청을 되풀이하므로 서버 오류가 계속되면 벗어날 수 없음. 홈은 세션 확인이 실패해도 비로그인으로 열림. */}
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          className="rounded-md border px-3 py-1.5 text-sm"
          onClick={() => window.location.reload()}
        >
          {t("action.retry")}
        </button>
        <Link
          to={ROUTES.home}
          className="rounded-md border px-3 py-1.5 text-sm"
        >
          {t("action.goHome")}
        </Link>
      </div>
    </main>
  );
}
