import { serverApiV3 } from "@/shared/api";

import {
  transformCampaignProposalPanel,
  transformProposalPanel,
} from "../lib/transform";
import {
  campaignProposalPanelSchema,
  campaignProposalResultSchema,
  proposalPanelSchema,
} from "../model/schema";

import type { CreatorDetailTarget } from "../model/types";

// 캠페인 제안 창·전송. 매칭은 캠페인을 고르고, 캠페인 진행은 그 캠페인 하나로 고정.

export async function fetchProposalPanel(targets: CreatorDetailTarget[]) {
  return transformProposalPanel(
    proposalPanelSchema.parse(
      await serverApiV3.post("/matching/influencer/proposal/panel", {
        targets: targets.map(toProposalTarget),
      }),
    ),
  );
}

export async function fetchCampaignProposalPanel(
  campaignIdx: number,
  targets: CreatorDetailTarget[],
) {
  return transformCampaignProposalPanel(
    campaignProposalPanelSchema.parse(
      await serverApiV3.post(
        `/campaign/${campaignIdx}/influencer-search/proposal/panel`,
        { targets: targets.map(toProposalTarget) },
      ),
    ),
  );
}

interface CampaignProposal {
  campaignIdx: number;
  targets: CreatorDetailTarget[];
  amount: number;
  /** 아래 셋은 공구형 캠페인만이고, 공구형이면 모두 필수. */
  groupBuyFeeRate?: number;
  /** `yyyy-MM-dd`. */
  groupBuyStartDate?: string;
  guaranteeAmount?: number;
}

/** 한 명이라도 같은 캠페인에 이미 제안했으면 전체가 409로 실패함. */
export async function sendCampaignProposal({
  targets,
  ...proposal
}: CampaignProposal) {
  await serverApiV3.post("/matching/influencer/proposal", {
    ...proposal,
    targets: targets.map(toProposalTarget),
  });
}

/**
 * 캠페인 진행의 제안. 이미 제안한 대상은 서버가 건너뛰고 나머지만 보냄.
 * 캠페인이 후속 처리 기간·최종 종료면 409.
 */
export async function sendCampaignProgressProposal({
  campaignIdx,
  targets,
  ...proposal
}: CampaignProposal) {
  const { results } = campaignProposalResultSchema.parse(
    await serverApiV3.post(
      `/campaign/${campaignIdx}/influencer-search/proposal`,
      { ...proposal, targets: targets.map(toProposalTarget) },
    ),
  );
  return {
    skippedCount: results.filter((result) => result.alreadyExisted).length,
  };
}

function toProposalTarget({
  platformIdx,
  platformId,
  categoryIdx,
}: CreatorDetailTarget) {
  return { platformIdx, platformId, categoryIdx };
}
