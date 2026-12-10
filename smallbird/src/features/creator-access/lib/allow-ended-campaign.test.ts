import { CREATOR_ACCESS_RULES } from "../model/access";
import { allowEndedCampaign } from "./allow-ended-campaign";

describe("allowEndedCampaign", () => {
  it("제한 등급이어도 전체 목록·상세·즐겨찾기를 열고 제안만 막는다", () => {
    const restricted = {
      ...CREATOR_ACCESS_RULES.restricted,
      level: "restricted" as const,
      isLoading: false,
    };

    expect(allowEndedCampaign(restricted)).toEqual({
      level: "restricted",
      isLoading: false,
      listLimit: null,
      canViewDetail: true,
      canBookmark: true,
      canPropose: false,
    });
  });

  it("등급을 읽는 중이어도 종료된 캠페인은 읽는 중으로 보지 않는다", () => {
    const loading = {
      ...CREATOR_ACCESS_RULES.subscribed,
      level: "subscribed" as const,
      isLoading: true,
    };

    expect(allowEndedCampaign(loading).isLoading).toBe(false);
  });

  it("구독자도 종료된 캠페인에서는 제안하지 못한다", () => {
    const subscribed = {
      ...CREATOR_ACCESS_RULES.subscribed,
      level: "subscribed" as const,
      isLoading: false,
    };

    expect(allowEndedCampaign(subscribed).canPropose).toBe(false);
  });
});
