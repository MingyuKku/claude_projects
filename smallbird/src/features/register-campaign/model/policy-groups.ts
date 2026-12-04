import type { CampaignPolicyAgreements } from "@/entities/campaign";

export type PolicyGroup = "policy" | "payment";

// 서버는 동의 4개를 한 객체로 받지만 화면은 7단계(캠페인 정책)와 8단계(서비스·결제 정책)가 따로 받음.
export const POLICY_KEYS_BY_GROUP = {
  policy: ["operation"],
  payment: ["service", "privacy", "reward"],
} as const satisfies Record<
  PolicyGroup,
  readonly (keyof CampaignPolicyAgreements)[]
>;

export function isPolicyGroupAgreed(
  policy: CampaignPolicyAgreements,
  group: PolicyGroup,
) {
  return POLICY_KEYS_BY_GROUP[group].every((key) => policy[key]);
}

/** 아직 동의하지 않은 첫 그룹의 단계. 모두 동의했으면 null. */
export function getFirstUnagreedPolicyStep(policy: CampaignPolicyAgreements) {
  if (!isPolicyGroupAgreed(policy, "policy")) return "policy";
  if (!isPolicyGroupAgreed(policy, "payment")) return "payment";
  return null;
}
