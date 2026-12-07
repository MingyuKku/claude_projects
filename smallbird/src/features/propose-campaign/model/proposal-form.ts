import type { ProposalCampaign } from "@/entities/creator";

const AMOUNT_MAX_DIGITS = 9;
const FEE_MAX = 100;

export interface ProposalForm {
  campaign: ProposalCampaign | null;
  amount: number | null;
  feeRate: number | null;
  /** 희망 공구 시작일 `yyyy-MM-dd`. */
  startDate: string | null;
  /** 최소 보장 개런티(원). */
  guaranteeAmount: number | null;
}

export const EMPTY_PROPOSAL_FORM: ProposalForm = {
  campaign: null,
  amount: null,
  feeRate: null,
  startDate: null,
  guaranteeAmount: null,
};

function parseDigits(text: string, maxDigits: number) {
  const digits = text.replace(/\D/g, "").replace(/^0+/, "");
  return digits === "" ? null : Number(digits.slice(0, maxDigits));
}

/** 숫자만 남기고 0·빈 값은 null. */
export function parseAmount(text: string) {
  return parseDigits(text, AMOUNT_MAX_DIGITS);
}

export function parseFeeRate(text: string) {
  const feeRate = parseDigits(text, String(FEE_MAX).length);
  return feeRate === null ? null : Math.min(feeRate, FEE_MAX);
}

/** 시안은 캠페인을 고르기 전에도 수수료 칸을 보이고 브랜드형을 골랐을 때만 숨김. */
export function isFeeVisible({ campaign }: ProposalForm) {
  return campaign === null || campaign.isGroupBuy;
}

/** 다 채웠으면 보낼 값, 아니면 null. 공구형이 아니면 공구 조건을 보내지 않음(보내면 서버가 거절함). */
export function toProposalValues({
  campaign,
  amount,
  feeRate,
  startDate,
  guaranteeAmount,
}: ProposalForm) {
  if (!campaign || amount === null) return null;
  const values = { campaignIdx: campaign.campaignIdx, amount };
  if (!campaign.isGroupBuy) return values;
  if (feeRate === null || startDate === null || guaranteeAmount === null) {
    return null;
  }
  return {
    ...values,
    groupBuyFeeRate: feeRate,
    groupBuyStartDate: startDate,
    guaranteeAmount,
  };
}

/** 인사말에서 처음 나오는 닉네임을 강조·치환하려고 나눔. 없으면 null. */
// 서버 인사말 형식: "안녕하세요, {크리에이터} 크리에이터님! {담당자} 담당자 입니다. …" — 담당자 이름은 " 담당자" 앞 낱말.
const MANAGER_PATTERN = /(\S+)(?= 담당자)/;

export function splitGreeting(message: string, nickname: string) {
  const index = nickname ? message.indexOf(nickname) : -1;
  if (index === -1) return null;
  const rest = message.slice(index + nickname.length);
  const match = MANAGER_PATTERN.exec(rest);
  const manager = match?.[0] ?? "";
  const managerAt = match?.index ?? 0;
  return {
    before: message.slice(0, index),
    beforeManager: rest.slice(0, managerAt),
    manager,
    after: rest.slice(managerAt + manager.length),
  };
}

/** 보낸 뒤 안내 문구 키. 캠페인 진행은 이미 제안한 대상을 서버가 건너뜀. */
export function toProposalResultKey(skippedCount: number, targetCount: number) {
  if (skippedCount === 0) return "result.sent" as const;
  if (skippedCount >= targetCount) return "result.allSkipped" as const;
  return "result.sentWithSkipped" as const;
}
