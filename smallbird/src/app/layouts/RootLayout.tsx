import { useEffect } from "react";
import { Outlet, useLocation, useNavigate } from "react-router";
import { toast } from "sonner";

import { useSubscriptionRequiredStore } from "@/shared/api";
import { SubscriptionRequiredAlert } from "@/shared/components/subscription-required-alert";
import { ROUTES } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { useRouteLoaderBridge } from "@/shared/lib";

import {
  rememberCurrentLocation,
  takeForbiddenNotice,
} from "../router/session-middleware";
import { NavigationProgress } from "./NavigationProgress";

const FORBIDDEN_TOAST_ID = "route-forbidden";

export function RootLayout() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const isSubscriptionRequired = useSubscriptionRequiredStore(
    (state) => state.isOpen,
  );
  const closeSubscriptionRequired = useSubscriptionRequiredStore(
    (state) => state.close,
  );
  useRouteLoaderBridge();

  // 그려진 화면의 주소를 세션 middleware에 알리고, 권한이 없어 이동을 막았으면 알림.
  useEffect(() => {
    rememberCurrentLocation(location);
    if (takeForbiddenNotice()) {
      toast.error(t("error.forbidden"), { id: FORBIDDEN_TOAST_ID });
    }
  }, [location, t]);

  function handleSubscribe() {
    closeSubscriptionRequired();
    void navigate(ROUTES.mypageSubscribe);
  }

  return (
    <>
      <NavigationProgress />
      <Outlet />
      <SubscriptionRequiredAlert
        open={isSubscriptionRequired}
        onCancel={closeSubscriptionRequired}
        onSubscribe={handleSubscribe}
      />
    </>
  );
}
