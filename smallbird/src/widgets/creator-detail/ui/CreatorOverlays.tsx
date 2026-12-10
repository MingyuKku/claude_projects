import {
  CreatorFullScreen,
  FocusLayer,
  toTargetsKey,
} from "@/entities/creator";
import { CreatorAccessAlert } from "@/features/creator-access";
import { ProposePanel, ProposeSheet } from "@/features/propose-campaign";
import { RemoveBookmarkDialog } from "@/features/remove-bookmark";
import { SaveBookmarkPanel, SaveBookmarkSheet } from "@/features/save-bookmark";

import { CreatorDetailPanel } from "./CreatorDetailPanel";
import { CreatorDetailSheet } from "./CreatorDetailSheet";

import type { CreatorOverlaysState } from "../model/use-creator-overlays";
import type { CreatorViewModel } from "@/entities/creator";
import type { ProposalCampaignSummary } from "@/features/propose-campaign";

interface CreatorOverlaysProps {
  overlays: CreatorOverlaysState;
  isTabletUp: boolean;
  isDesktop: boolean;
  /** 캠페인 진행: 제안을 이 캠페인 하나로 고정. */
  proposalCampaignIdx?: number;
  /** 공구형 캠페인 진행: 제안 창에 캠페인 목록 대신 보이는 기본 정보. */
  proposalCampaignSummary?: ProposalCampaignSummary;
  /** 캠페인 진행: 상세에서 이 플랫폼의 계정에만 제안함. */
  proposalPlatformIdx?: number;
  /** 공구형 캠페인 진행: 상세의 지수 분석에 공구 영향력 지수만 보임. */
  isGroupBuyCampaign?: boolean;
}

// PC는 드로어, TAB·MO는 전체 화면(`hasPanel`일 때 목록을 덮음). 제안 창은 상세 위에, 저장 창은 그 위에 뜸.
export function CreatorOverlays({
  overlays,
  isTabletUp,
  isDesktop,
  proposalCampaignIdx,
  proposalCampaignSummary,
  proposalPlatformIdx,
  isGroupBuyCampaign,
}: CreatorOverlaysProps) {
  const { detailCreator, saveTargets, proposeTargets } = overlays;
  const { openPropose } = overlays;
  const handleClickPropose =
    openPropose && ((creator: CreatorViewModel) => openPropose([creator]));

  // 캠페인 진행은 단계 사이드바 때문에 TAB 폭이 좁아 일괄 창을 한 열로 쌓음.
  const isStacked = isTabletUp && proposalCampaignIdx !== undefined;

  // 위 창을 닫고 돌아왔을 때 보던 탭·입력이 남도록 아래 창은 숨기기만 함.
  const fullScreen = (
    <CreatorFullScreen>
      {detailCreator && (
        <div
          className="h-full"
          hidden={saveTargets !== null || proposeTargets !== null}
        >
          <CreatorDetailPanel
            key={detailCreator.key}
            creator={detailCreator}
            layout={isTabletUp ? "tablet" : "mobile"}
            onClose={overlays.closeDetail}
            onClickBookmark={overlays.toggleBookmark}
            onClickPropose={handleClickPropose}
            proposalPlatformIdx={proposalPlatformIdx}
            isGroupBuyCampaign={isGroupBuyCampaign}
          />
        </div>
      )}
      {proposeTargets && (
        <FocusLayer
          className="h-full outline-none"
          hidden={saveTargets !== null}
        >
          <ProposePanel
            key={toTargetsKey(proposeTargets)}
            targets={proposeTargets}
            isTabletUp={isTabletUp}
            isStacked={isStacked}
            onClose={overlays.closePropose}
            onProposed={overlays.handleProposed}
            onClickBookmark={overlays.toggleBookmark}
            fixedCampaignIdx={proposalCampaignIdx}
            fixedCampaignSummary={proposalCampaignSummary}
          />
        </FocusLayer>
      )}
      {saveTargets && (
        <FocusLayer className="h-full outline-none">
          <SaveBookmarkPanel
            targets={saveTargets}
            isTabletUp={isTabletUp}
            isStacked={isStacked}
            onClose={overlays.closeSave}
            onSaved={overlays.handleSaved}
            onSaveFailed={overlays.handleSaveFailed}
          />
        </FocusLayer>
      )}
    </CreatorFullScreen>
  );

  return (
    <>
      {isDesktop ? (
        <>
          <CreatorDetailSheet
            creator={detailCreator}
            onClose={overlays.closeDetail}
            onClickBookmark={overlays.toggleBookmark}
            onClickPropose={handleClickPropose}
            proposalPlatformIdx={proposalPlatformIdx}
            isGroupBuyCampaign={isGroupBuyCampaign}
          />
          <ProposeSheet
            targets={proposeTargets}
            onClose={overlays.closePropose}
            onProposed={overlays.handleProposed}
            onClickBookmark={overlays.toggleBookmark}
            fixedCampaignIdx={proposalCampaignIdx}
            fixedCampaignSummary={proposalCampaignSummary}
          />
          <SaveBookmarkSheet
            targets={saveTargets}
            onClose={overlays.closeSave}
            onSaved={overlays.handleSaved}
            onSaveFailed={overlays.handleSaveFailed}
          />
        </>
      ) : (
        overlays.hasPanel && fullScreen
      )}
      <RemoveBookmarkDialog
        targets={overlays.removeTargets}
        folderIdx={overlays.removeFolderIdx}
        onClose={overlays.closeRemove}
        onRemoved={overlays.handleRemoved}
      />
      <CreatorAccessAlert
        open={overlays.isAccessAlertOpen}
        isGuest={overlays.isGuestAccess}
        onClose={overlays.closeAccessAlert}
      />
    </>
  );
}
