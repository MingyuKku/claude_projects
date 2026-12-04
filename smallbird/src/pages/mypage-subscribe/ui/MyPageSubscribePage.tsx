import { useState } from "react";
import { useOutletContext, useSearchParams } from "react-router";

import { useNavigateToLogin } from "@/entities/session";
import {
  getSubscribedTypes,
  IS_USAGE_MOCK_ENABLED,
  isBillingPeriod,
  isActiveProductType,
  useBillingCards,
  useRevalidatePaymentsOnReturn,
  useSubscriptions,
} from "@/entities/subscription";
import { SubscriptionPlanList } from "@/features/browse-subscription-plans";
import {
  CheckoutPanel,
  PaymentResultHandler,
} from "@/features/checkout-subscription";
import {
  BillingCardList,
  BillingCardResultHandler,
  RegisterCardDialog,
} from "@/features/manage-billing-cards";
import { SubscribedProductTable } from "@/features/manage-subscription";
import { LIST_QUERY_PARAMS, PaymentHistory } from "@/features/payment-history";
import { SubscriptionUsageDashboard } from "@/features/view-subscription-usage";
import { EmptyState } from "@/shared/components/empty-state";
import { useFilterScreen } from "@/shared/components/list-filter";
import { LoginRequiredAlert } from "@/shared/components/login-required-alert";
import { StickyTabBar } from "@/shared/components/sticky-tab-bar";
import { useTranslation } from "@/shared/i18n";
import { usePanelParam, useTabParam } from "@/shared/lib";
import { Tabs, TabsContent } from "@/shared/ui/tabs";
import { ShellTopSlot } from "@/widgets/app-shell";

import {
  CHECKOUT_PERIOD_PARAM,
  CHECKOUT_PLAN_PARAM,
  PANEL_PARAM,
  SUBSCRIBE_PANELS,
  SUBSCRIBE_TABS,
  USAGE_TYPE_PARAM,
} from "../model/tabs";
import { PlanCardsSkeleton } from "./PlanCardsSkeleton";
import { SubscribedProductSkeleton } from "./SubscribedProductSkeleton";
import { SubscriptionPlansGate } from "./SubscriptionPlansGate";
import { SubscriptionsGate } from "./SubscriptionsGate";
import { UsageSkeleton } from "./UsageSkeleton";

import type { SessionViewModel } from "@/entities/session";
import type {
  ActiveProductType,
  BillingPeriod,
  Subscription,
} from "@/entities/subscription";

const CONTENT_WIDTH_CLASS_NAME = "mx-auto w-full max-w-292.5";
// 본문 안의 z-index(고정 제목줄 등)가 같은 층의 겹치는 스크롤 막대·당겨서 새로고침 표시(z-30) 위로 올라오지 않게
// 탭 본문을 isolate로 가둠.
const TAB_CONTENT_CLASS_NAME = `isolate ${CONTENT_WIDTH_CLASS_NAME}`;
// 탭을 바꾸면 하위 화면·상품 세그먼트·결제 내역 목록 쿼리(검색·필터·쪽)를 지움.
const RESET_PARAMS = [
  PANEL_PARAM,
  CHECKOUT_PLAN_PARAM,
  CHECKOUT_PERIOD_PARAM,
  USAGE_TYPE_PARAM,
  ...LIST_QUERY_PARAMS,
];

// 셸(헤더·LNB)은 app 레이어의 MypageLayout이 감쌈. 탭·세그먼트·하위 화면은 URL 쿼리가 소유함(뒤로 가기로 닫히고 새로고침해도 유지).
// 비로그인(session null)은 구독 탭의 상품만 봄. 탭 줄은 그대로 두고 다른 탭과 "구독하기"는 로그인 안내 알럿을 띄움.
export function MyPageSubscribePage() {
  const { t } = useTranslation("pages/mypage-subscribe");
  const { t: tCommon } = useTranslation();
  const session = useOutletContext<SessionViewModel | null>();
  const navigateToLogin = useNavigateToLogin();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isLoginAlertOpen, setIsLoginAlertOpen] = useState(false);
  const { tab: requestedTab, setTab } = useTabParam({
    tabs: SUBSCRIBE_TABS,
    defaultTab: "plans",
    resetParams: RESET_PARAMS,
    history: "replace",
  });
  const { panel, openPanel, closePanel } = usePanelParam({
    param: PANEL_PARAM,
    panels: SUBSCRIBE_PANELS,
    linkedParams: [CHECKOUT_PLAN_PARAM, CHECKOUT_PERIOD_PARAM],
  });
  const filterScreen = useFilterScreen("desktop");
  const isGuest = session === null;
  // 비로그인은 주소로 다른 탭을 넣어도 구독 탭을 보임.
  const tab = isGuest ? "plans" : requestedTab;
  // 구독하기를 누르기 전에 읽어 두어 카드가 없는지 바로 알 수 있게 함(결제 화면도 같은 키를 읽어 한 번만 요청함).
  const { data: cards } = useBillingCards({ isEnabled: !isGuest });
  // 결제 화면 주소로 바로 들어왔을 때 이미 구독 중인 상품인지 확인함(구독 탭·결제내역과 같은 키라 한 번만 요청함).
  const { data: subscriptions } = useSubscriptions({ isEnabled: !isGuest });
  // MO 결제 내역은 캐시가 있으면 스스로 다시 읽지 않아, 이 화면을 떠날 때 낡았다고 표시해 다시 들어오면 한 번 읽게 함.
  useRevalidatePaymentsOnReturn();

  const checkoutParam = searchParams.get(CHECKOUT_PLAN_PARAM);
  const checkoutType = isActiveProductType(checkoutParam)
    ? checkoutParam
    : null;
  const periodParam = searchParams.get(CHECKOUT_PERIOD_PARAM);
  const checkoutPeriod = isBillingPeriod(periodParam) ? periodParam : "monthly";
  // 결제 화면은 구독 탭에서 상품이 정해졌을 때만 열림(주소를 직접 고쳐 다른 탭·잘못된 상품을 넣어도 무시).
  const isCheckoutRequested =
    !isGuest &&
    panel === "checkout" &&
    tab === "plans" &&
    checkoutType !== null;
  // 구독 중인 상품은 구독 탭의 버튼이 비활성이라 결제 화면에 갈 수 없고, 주소로 바로 들어와도 열지 않고 구독 탭("구독 중" 카드)을 보임.
  // 구독 목록을 읽기 전에는 알 수 없어 결제 화면이 먼저 열림. 서버도 결제를 `ALREADY_SUBSCRIBED`로 거절함.
  // 결제할 일이 없으므로 카드 확인보다 먼저 봄(카드가 0장이어도 카드 등록 안내를 띄우지 않음).
  const isAlreadySubscribed =
    isCheckoutRequested &&
    subscriptions !== undefined &&
    getSubscribedTypes(subscriptions).has(checkoutType);
  // 등록된 카드가 없으면 결제 화면 대신 구독 탭에서 카드 등록 안내를 띄움. 주소로 바로 들어와도 같음.
  // 카드를 읽기 전에는 알 수 없어 결제 화면이 먼저 열리고, 읽은 뒤 0장이면 구독 탭으로 돌아와 안내함.
  const isCardRequired =
    isCheckoutRequested && !isAlreadySubscribed && cards?.length === 0;
  const isCheckout =
    isCheckoutRequested && !isAlreadySubscribed && !isCardRequired;
  // TAB의 결제내역 필터 화면은 탭 줄까지 덮는 본문 전체 화면(탭 숨김은 의도).
  const isTabletFilter = tab === "payments" && filterScreen.isOpen;
  // 탭 줄이 스크롤 영역 밖이라 <Tabs>의 gap이 줄과 본문 사이에 닿지 않으므로, 그 간격(ds-gap-6)을 본문 위 여백으로 둠.
  const tabContentTopClassName = isTabletFilter ? "" : "ds-pt-6";

  // 이용요약 세그먼트: 쿼리가 없으면 구독 중인 첫 상품, 구독이 없으면 모집형.
  const typeParam = searchParams.get(USAGE_TYPE_PARAM);

  function resolveUsageType(subscriptions: Subscription[]): ActiveProductType {
    if (isActiveProductType(typeParam)) return typeParam;
    const firstSubscribed = subscriptions
      .map((item) => item.type)
      .find(isActiveProductType);
    return firstSubscribed ?? "recruit";
  }

  function handleChangeTab(next: string) {
    if (isGuest && next !== "plans") {
      setIsLoginAlertOpen(true);
      return;
    }
    setTab(next);
  }

  function handleSubscribe(type: ActiveProductType, period: BillingPeriod) {
    if (isGuest) {
      setIsLoginAlertOpen(true);
      return;
    }
    openPanel("checkout", {
      [CHECKOUT_PLAN_PARAM]: type,
      [CHECKOUT_PERIOD_PARAM]: period,
    });
  }

  function handleChangeUsageType(next: ActiveProductType) {
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        params.set(USAGE_TYPE_PARAM, next);
        return params;
      },
      { replace: true },
    );
  }

  if (isCheckout) {
    return (
      <>
        <title>{t("title")}</title>
        <div
          className={`${CONTENT_WIDTH_CLASS_NAME} pt-2 pb-4 tablet:pt-4 tablet:pb-5 desktop:pt-5`}
        >
          <SubscriptionPlansGate>
            {(catalog) => (
              <CheckoutPanel
                catalog={catalog}
                type={checkoutType}
                period={checkoutPeriod}
                onCancel={closePanel}
              />
            )}
          </SubscriptionPlansGate>
        </div>
      </>
    );
  }

  const planList = (
    <SubscriptionPlansGate>
      {(catalog) =>
        isGuest ? (
          <SubscriptionPlanList
            catalog={catalog}
            subscriptions={[]}
            onSubscribe={handleSubscribe}
          />
        ) : (
          <SubscriptionsGate skeleton={<PlanCardsSkeleton />}>
            {(subscriptions) => (
              <SubscriptionPlanList
                catalog={catalog}
                subscriptions={subscriptions}
                onSubscribe={handleSubscribe}
              />
            )}
          </SubscriptionsGate>
        )
      }
    </SubscriptionPlansGate>
  );

  return (
    <>
      <title>{t("title")}</title>
      <LoginRequiredAlert
        open={isLoginAlertOpen}
        onCancel={() => setIsLoginAlertOpen(false)}
        onLogin={() => {
          setIsLoginAlertOpen(false);
          navigateToLogin();
        }}
      />
      {!isGuest && <PaymentResultHandler />}
      {/* 카드를 등록하고 돌아오면 구독하려던 상품·결제 주기의 결제 화면을 다시 열어 이어서 결제하게 함. */}
      <RegisterCardDialog
        open={isCardRequired}
        onCancel={closePanel}
        returnParams={
          checkoutType
            ? {
                [PANEL_PARAM]: "checkout",
                [CHECKOUT_PLAN_PARAM]: checkoutType,
                [CHECKOUT_PERIOD_PARAM]: checkoutPeriod,
              }
            : undefined
        }
      />
      {/* 결제내역 탭의 카드 추가 후에는 카드가 보이는 결제내역 탭으로 옮김. */}
      {!isGuest && (
        <BillingCardResultHandler
          onRegistered={(params) => params.set("tab", "payments")}
        />
      )}
      <Tabs value={tab} onValueChange={handleChangeTab} className="ds-gap-6">
        {!isTabletFilter && (
          // 탭 줄은 스크롤 영역 밖 고정 영역에 그려, 겹치는 스크롤 막대와 당겨서 새로고침 표시가 탭 줄 아래에서 시작함.
          <ShellTopSlot>
            <StickyTabBar
              placement="slot"
              gutter="var(--mypage-gutter)"
              className="desktop:pt-5"
              tabs={SUBSCRIBE_TABS.map((subscribeTab) => ({
                value: subscribeTab,
                label: t(`tabs.${subscribeTab}`),
              }))}
            />
          </ShellTopSlot>
        )}
        <TabsContent
          value="plans"
          className={`${TAB_CONTENT_CLASS_NAME} ${tabContentTopClassName} pb-4 tablet:pb-5`}
        >
          {planList}
        </TabsContent>
        <TabsContent
          value="usage"
          className={`${TAB_CONTENT_CLASS_NAME} ${tabContentTopClassName} pb-4 tablet:pb-5`}
        >
          {/* 이용요약 API가 없어 목은 개발 서버에서만 그리고, 빌드(stage·prod)에서는 이 탭만 준비 중으로 둠. API가 공개되면 지움. */}
          {IS_USAGE_MOCK_ENABLED ? (
            <SubscriptionsGate skeleton={<UsageSkeleton />}>
              {(subscriptions) => (
                <SubscriptionUsageDashboard
                  type={resolveUsageType(subscriptions)}
                  onChangeType={handleChangeUsageType}
                />
              )}
            </SubscriptionsGate>
          ) : (
            <div className="flex min-h-80 items-center justify-center">
              <EmptyState
                type="construction"
                title={tCommon("status.comingSoon")}
              />
            </div>
          )}
        </TabsContent>
        <TabsContent
          value="payments"
          className={`${TAB_CONTENT_CLASS_NAME} ${tabContentTopClassName} flex flex-col ds-gap-6 pb-4 tablet:pb-5`}
        >
          {!isTabletFilter && (
            <>
              <BillingCardList />
              <SubscriptionsGate skeleton={<SubscribedProductSkeleton />}>
                {(subscriptions) => (
                  <SubscribedProductTable subscriptions={subscriptions} />
                )}
              </SubscriptionsGate>
            </>
          )}
          <PaymentHistory />
        </TabsContent>
      </Tabs>
    </>
  );
}
