import { useState } from "react";
import { useNavigate } from "react-router";

import { useNavigateToLogin } from "@/entities/session";
import { IS_GUEST_CREATOR_SEARCH_ENABLED } from "@/features/creator-access";
import { MainCard } from "@/shared/components/cards";
import { LoginRequiredAlert } from "@/shared/components/login-required-alert";
import { MEDIA_QUERY } from "@/shared/config";
import { ROUTES } from "@/shared/config/routes";
import { useTranslation } from "@/shared/i18n";
import { usePromiseState } from "@/shared/lib";
import { useMediaQuery } from "@/shared/lib/use-media-query";
import { cn } from "@/shared/lib/utils";

import { useTapAction } from "../lib/use-tap-action";

import type { SessionViewModel } from "@/entities/session";

// to가 없는 카드는 갈 화면이 아직 없어 비활성. 시안의 기본 모습은 유지하고 클릭만 막으며, 화면이 연결될 때 to를 채움.
// isLoginRequired 카드는 비로그인이 누르면 로그인 안내 알럿을 띄움(디자인팀 QA 2026-10-28).
// 요금 안내는 비로그인도 볼 수 있는 구독 상품 화면으로 감(마이페이지 QA 2026-11-16).
// isMasterOnly 카드는 Sub ID가 들어갈 수 없는 화면이라 LNB 구독 메뉴처럼 비활성(툴팁 없음).
const CARDS = [
  {
    key: "recommend",
    to: ROUTES.creatorSearch,
    ...(IS_GUEST_CREATOR_SEARCH_ENABLED ? {} : { isLoginRequired: true }),
  },
  { key: "campaign", to: ROUTES.campaign, isLoginRequired: true },
  { key: "pricing", to: ROUTES.mypageSubscribe, isMasterOnly: true },
] as const;

interface TapCardProps {
  onTap: () => void;
  size: "default" | "mobile";
  title: string;
  description: string;
}

function TapCard({ onTap, ...props }: TapCardProps) {
  const tapHandlers = useTapAction(onTap);

  return (
    <MainCard
      {...props}
      {...tapHandlers}
      className="tablet:min-w-0 tablet:flex-1"
    />
  );
}

interface FeatureCardsProps {
  /** 셸과 같은 세션 확인 결과(라우터 loader가 넘긴 Promise). */
  session: Promise<SessionViewModel>;
  className?: string;
}

// 카드 3개. 요금 안내는 비로그인·Master면 구독 화면으로 이동함(Sub ID는 비활성).
// 캠페인 등록/운영은 대상 화면이 생길 때까지 비활성. 캠페인 등록/운영은 비로그인이 누르면 로그인 안내 알럿을 띄움.
// 크리에이터 추천은 비로그인 검색 미리보기가 켜져 있으면 비로그인도 바로 이동하고, 꺼져 있으면 로그인 안내 알럿을 띄움.
export function FeatureCards({ session, className }: FeatureCardsProps) {
  const { t } = useTranslation("pages/home");
  const isMobile = useMediaQuery(MEDIA_QUERY.mobile);
  const navigate = useNavigate();
  const navigateToLogin = useNavigateToLogin();
  const { result } = usePromiseState(session);
  const [loginAlertTarget, setLoginAlertTarget] = useState<string | null>(null);
  // 세션을 확인하는 동안에는 비로그인으로 단정하지 않음(로그인한 사용자에게 알럿이 뜨지 않게). 확인이 끝나 401·오류·권한 거부면 비로그인.
  const isGuest =
    result !== undefined &&
    !(result.status === "fulfilled" && result.value.isAllowed);
  const isSubAccount =
    result?.status === "fulfilled" &&
    result.value.isAllowed &&
    result.value.authority === "SUB";

  return (
    <div
      className={cn(
        "flex w-full flex-wrap items-start justify-center gap-2 tablet:flex-nowrap tablet:items-stretch tablet:gap-4",
        className,
      )}
    >
      {CARDS.map((card) => {
        const { key } = card;
        const to = "to" in card ? card.to : undefined;
        const isLoginRequired = "isLoginRequired" in card;
        const isBlockedForSub = "isMasterOnly" in card && isSubAccount;
        if (isLoginRequired && isGuest) {
          return (
            <TapCard
              key={key}
              onTap={() => setLoginAlertTarget(card.to)}
              size={isMobile ? "mobile" : "default"}
              title={t(`card.${key}.title`)}
              description={t(`card.${key}.description`)}
            />
          );
        }
        if (isBlockedForSub) {
          return (
            <MainCard
              key={key}
              size={isMobile ? "mobile" : "default"}
              title={t(`card.${key}.title`)}
              description={t(`card.${key}.description`)}
              aria-disabled="true"
              className="cursor-not-allowed hover:bg-blue-50 tablet:min-w-0 tablet:flex-1"
            />
          );
        }
        if (!to) {
          return (
            // MainCard의 title은 카드 제목이라 툴팁(title 속성)은 감싸는 요소에 둠.
            <span key={key} title={t("card.comingSoon")} className="contents">
              <MainCard
                size={isMobile ? "mobile" : "default"}
                title={t(`card.${key}.title`)}
                description={t(`card.${key}.description`)}
                aria-disabled="true"
                className="cursor-not-allowed hover:bg-blue-50 tablet:min-w-0 tablet:flex-1"
              />
            </span>
          );
        }
        return (
          <TapCard
            key={key}
            onTap={() => void navigate(to)}
            size={isMobile ? "mobile" : "default"}
            title={t(`card.${key}.title`)}
            description={t(`card.${key}.description`)}
          />
        );
      })}
      <LoginRequiredAlert
        open={loginAlertTarget !== null}
        onCancel={() => setLoginAlertTarget(null)}
        onLogin={() => {
          setLoginAlertTarget(null);
          navigateToLogin(loginAlertTarget ?? undefined);
        }}
      />
    </div>
  );
}
