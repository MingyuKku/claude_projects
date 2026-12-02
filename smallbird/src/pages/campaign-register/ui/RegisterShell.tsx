import { useOutletContext } from "react-router";

import { CampaignDemoTag, useBackToCampaignStatus } from "@/entities/campaign";
import { useTranslation } from "@/shared/i18n";
import { FocusShell } from "@/widgets/app-shell";

import type { SessionViewModel } from "@/entities/session";
import type { ReactNode } from "react";

interface RegisterShellProps {
  isDemo?: boolean;
  sidebar?: ReactNode;
  children?: ReactNode;
  isPullToRefreshEnabled?: boolean;
}

// 등록 화면 셸: 헤더 "<" + "캠페인 등록". "<"는 늘 캠페인 현황으로 가고(마지막에 보던 탭·검색·쪽 유지), 브라우저 뒤로가기는 기록을 따름(스펙 §3 셸).
export function RegisterShell({
  isDemo = false,
  sidebar,
  children,
  isPullToRefreshEnabled,
}: RegisterShellProps) {
  const { t } = useTranslation("pages/campaign-register");
  const session = useOutletContext<SessionViewModel>();
  const backToStatus = useBackToCampaignStatus();

  return (
    <>
      <title>{t("title")}</title>
      <FocusShell
        session={session}
        title={t("title")}
        titleBadge={isDemo ? <CampaignDemoTag /> : undefined}
        sidebar={sidebar}
        onBack={backToStatus}
        isPullToRefreshEnabled={isPullToRefreshEnabled}
      >
        {/* 1440보다 넓은 화면은 1440일 때 본문 폭(1440 - 사이드바 222 = 1218)을 유지하고 가운데 둠(캠페인 진행과 같음, 사용자 12-02). */}
        <div className="mx-auto flex min-h-0 w-full max-w-304.5 flex-1 flex-col">
          {children}
        </div>
      </FocusShell>
    </>
  );
}
