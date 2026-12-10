import type { CreatorAccess } from "../model/use-creator-access";

/** 최종 종료된 캠페인은 이용 등급과 관계없이 탐색·즐겨찾기가 가능하고 제안만 불가임. 등급이 필요 없어 읽는 중으로 보지 않음. */
export function allowEndedCampaign(access: CreatorAccess): CreatorAccess {
  return {
    ...access,
    isLoading: false,
    listLimit: null,
    canViewDetail: true,
    canBookmark: true,
    canPropose: false,
  };
}
