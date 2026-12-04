import type { CampaignDraft } from "@/entities/campaign";

// 캠페인 유형만 기본 선택(제품발송형)으로 채움. 서버에 저장된 값이 있으면 그 값을 쓰고, 비어 있는 칸만 채움.
// 3·4단계(플랫폼·성별·연령대·주제·유지기간·2차 저작권)는 기본 선택을 두지 않음(스펙 §3 선택형 입력, 기본값대로 제출 방지).

const DEFAULT_PRODUCT_TYPE = "PRODUCT_DELIVERY";

export function applyDraftDefaults(
  draft: CampaignDraft,
  { hasServerCampaignType = false }: { hasServerCampaignType?: boolean } = {},
): CampaignDraft {
  const { info } = draft;
  return {
    ...draft,
    // 서버가 모르는 유형(v2)이면 채우지 않아 유형이 바뀐 것으로 처리되지 않게 함.
    info: {
      ...info,
      campaignType:
        info.campaignType ??
        (hasServerCampaignType ? null : DEFAULT_PRODUCT_TYPE),
    },
  };
}
