import { ChevronRight, Mail } from "lucide-react";
import { tryit } from "radash";
import { useState } from "react";
import { toast } from "sonner";

import { useRefreshCampaignDetail } from "@/entities/campaign";
import {
  LoadError,
  CreatorPanel,
  SelectedCreatorSection,
  sendCampaignProgressProposal,
  sendCampaignProposal,
  useCheckedTargets,
  useProposalPanel,
  useCreatorTerms,
} from "@/entities/creator";
import { isApiError } from "@/shared/api";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { SkeletonGroup } from "@/shared/components/skeleton-presets";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Skeleton } from "@/shared/ui/skeleton";

import {
  EMPTY_PROPOSAL_FORM,
  toProposalResultKey,
  toProposalValues,
} from "../model/proposal-form";
import { GreetingPreview } from "./GreetingPreview";
import { ProposalFields } from "./ProposalFields";
import { ProposeProfile } from "./ProposeProfile";

import type { ProposalCampaignSummary } from "./CampaignSummary";
import type { CreatorViewModel } from "@/entities/creator";

/** 매칭: 고른 사람 중 같은 캠페인에 이미 제안한 사람이 있음. 캠페인 진행: 제안 기간이 끝남. */
const CONFLICT_STATUS = 409;

interface ProposePanelProps {
  /** 한 명이면 개별, 여러 명이면 일괄 제안. 처음엔 모두 체크됨. */
  targets: CreatorViewModel[];
  /** TAB부터 일괄 제안은 두 열 한 화면, MO는 크리에이터 → 제안 작성 두 단계. */
  isTabletUp: boolean;
  /** 폭이 좁은 TAB. 일괄 제안의 선택 목록을 작성 칸 위에 쌓음. */
  isStacked?: boolean;
  onClose: () => void;
  onProposed: () => void;
  onClickBookmark: (creator: CreatorViewModel) => void;
  /** 캠페인 진행: 이 캠페인 하나로만 제안(카드를 미리 골라 둠). 이미 제안한 대상은 서버가 건너뜀. */
  fixedCampaignIdx?: number;
  /** 공구형 캠페인 진행: 캠페인 카드 대신 보이는 기본 정보. */
  fixedCampaignSummary?: ProposalCampaignSummary;
}

// 캠페인·금액(공구형은 수수료·시작일·개런티도)을 채워야 보낼 수 있음.
export function ProposePanel({
  targets,
  isTabletUp,
  isStacked,
  onClose,
  onProposed,
  onClickBookmark,
  fixedCampaignIdx,
  fixedCampaignSummary,
}: ProposePanelProps) {
  const { t } = useTranslation("features/propose-campaign");
  const { term } = useCreatorTerms();
  const { t: tCommon } = useTranslation();
  const { checkedKeys, checkedTargets, changeChecked } =
    useCheckedTargets(targets);
  const { panel, isLoading, isError, reload } = useProposalPanel(
    checkedTargets,
    fixedCampaignIdx,
  );
  const refreshCampaignDetail = useRefreshCampaignDetail(fixedCampaignIdx);
  const [pickedForm, setForm] = useState(EMPTY_PROPOSAL_FORM);
  // 체크를 바꿔 목록이 달라지면 목록에서 사라진 캠페인은 고른 것으로 보지 않음.
  const isPickedCampaignListed =
    !pickedForm.campaign ||
    !panel ||
    panel.campaigns.some(
      ({ campaignIdx }) => campaignIdx === pickedForm.campaign?.campaignIdx,
    );
  const listedForm = isPickedCampaignListed
    ? pickedForm
    : { ...pickedForm, campaign: null };
  // 고정 캠페인은 고를 것이 없어 처음부터 그 카드를 고른 것으로 봄.
  const fixedCampaign =
    fixedCampaignIdx === undefined ? undefined : panel?.campaigns[0];
  const form =
    fixedCampaign && !listedForm.campaign
      ? { ...listedForm, campaign: fixedCampaign }
      : listedForm;
  const [isWriting, setIsWriting] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const [firstTarget] = targets;
  const isBatch = targets.length > 1;
  const isListVisible = isBatch && (isTabletUp || !isWriting);
  const isFormVisible = !isBatch || isTabletUp || isWriting;
  const isSingleColumn = isStacked && isBatch;
  const isEdgeScroll = !isListVisible || isSingleColumn;
  const creatorList = isListVisible && (
    <SelectedCreatorSection
      targets={targets}
      checkedKeys={checkedKeys}
      onChangeChecked={changeChecked}
      isStacked={isSingleColumn}
    />
  );
  const values = toProposalValues(form);
  const isProposeDisabled =
    !values || checkedTargets.length === 0 || isLoading || isError || isSending;
  const [firstInfo] = panel?.creators ?? [];

  async function handleClickPropose() {
    if (!values) return;
    setIsSending(true);
    // 고정 캠페인은 응답 값이 아니라 이 화면의 캠페인 주소로 보냄.
    const proposal = {
      ...values,
      campaignIdx: fixedCampaignIdx ?? values.campaignIdx,
      targets: checkedTargets,
    };
    const [error, sent] = await tryit(async () =>
      fixedCampaignIdx === undefined
        ? (await sendCampaignProposal(proposal), { skippedCount: 0 })
        : sendCampaignProgressProposal(proposal),
    )();
    setIsSending(false);

    if (error) {
      const isConflict = isApiError(error) && error.status === CONFLICT_STATUS;
      toast.error(
        isConflict
          ? t(
              fixedCampaignIdx === undefined
                ? "result.duplicated"
                : "result.closed",
            )
          : tCommon("error.unexpected"),
      );
      return;
    }
    toast(
      t(toProposalResultKey(sent.skippedCount, proposal.targets.length), {
        count: sent.skippedCount,
      }),
    );
    refreshCampaignDetail();
    onProposed();
  }

  function renderForm() {
    if (isError) {
      return <LoadError onClickRetry={() => void reload()} />;
    }
    if (!panel) {
      return (
        <SkeletonGroup>
          <Skeleton className="h-60 w-full" />
        </SkeletonGroup>
      );
    }
    return (
      <>
        <ProposalFields
          campaigns={panel.campaigns}
          form={form}
          onChangeForm={setForm}
          campaignSummary={fixedCampaignSummary}
        />
        {firstInfo && (
          <GreetingPreview
            message={firstInfo.greetingMessage}
            nickname={firstInfo.nickname}
            isBatch={isBatch}
          />
        )}
      </>
    );
  }

  return (
    <CreatorPanel
      title={isBatch ? t("title.batch") : term("propose")}
      onClose={onClose}
    >
      <div
        className={cn(
          "flex min-h-0 flex-1 ds-gap-5",
          isBatch ? "ds-px-5 ds-pt-5" : "px-5 pt-4",
        )}
      >
        {!isSingleColumn && creatorList}
        {isFormVisible && (
          // 고른 카드의 바깥 링이 스크롤 영역에 잘리지 않게 링 폭만큼 여백을 둠.
          // 미리보기 칸이 남는 높이를 채우도록 안쪽 래퍼 높이를 창에 맞춤(자리가 모자라면 미리보기가 글 높이만큼 늘어 창 전체가 스크롤).
          // 한 열일 때는 스크롤바가 카드 테두리를 덮지 않게 창 오른쪽 여백 안에 둠.
          <ScrollPanel
            className={cn(
              "-m-1 min-w-0 flex-1",
              isEdgeScroll && (isBatch ? "-mr-(--ds-p-5)" : "-mr-5"),
              !isSingleColumn &&
                "[&>[data-slot=scroll-area-viewport]>div]:h-full",
            )}
            contentClassName={cn(
              "flex min-h-0 flex-col ds-gap-4 p-1",
              isEdgeScroll && (isBatch ? "ds-pr-5" : "pr-5"),
            )}
          >
            {isSingleColumn && (
              <div className="shrink-0 pb-1">{creatorList}</div>
            )}
            {!isBatch && firstTarget && (
              <ProposeProfile
                creator={firstTarget}
                platformUrl={firstInfo?.platformUrl ?? firstTarget.platformUrl}
                onClickBookmark={() => onClickBookmark(firstTarget)}
              />
            )}
            {renderForm()}
          </ScrollPanel>
        )}
      </div>
      <footer
        className={cn(
          "grid shrink-0 ds-gap-5 ds-p-5",
          isBatch && "desktop:grid-cols-2",
        )}
      >
        {/* PC 일괄 제안은 버튼이 오른쪽 열 폭만 차지함. */}
        {isBatch && <span aria-hidden className="hidden desktop:block" />}
        {isFormVisible ? (
          <Button
            // PC 일괄: 오른쪽 열 내용이 링 여백만큼 안쪽에서 시작하므로 버튼도 같은 자리·폭에 맞춤.
            className={cn(
              "tablet:h-9.5 tablet:justify-self-end desktop:h-10 desktop:justify-self-auto",
              isBatch && "desktop:ml-1",
            )}
            disabled={isProposeDisabled}
            onClick={() => void handleClickPropose()}
          >
            <Mail />
            {term("propose")}
          </Button>
        ) : (
          <Button
            variant="outline"
            disabled={checkedTargets.length === 0}
            onClick={() => setIsWriting(true)}
          >
            {term("nextStep")}
            <ChevronRight />
          </Button>
        )}
      </footer>
    </CreatorPanel>
  );
}
