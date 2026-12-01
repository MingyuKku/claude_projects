import { buildInfluencerPreviewUrl, getInfluencerOrigin } from "./preview-url";

describe("getInfluencerOrigin", () => {
  it("운영 광고주 사이트에서는 운영 인플루언서 사이트를 연다", () => {
    expect(getInfluencerOrigin("client.bigbird.co.kr")).toBe(
      "https://bigbird.co.kr",
    );
  });

  it("stage와 로컬에서는 stage 인플루언서 사이트를 연다", () => {
    expect(getInfluencerOrigin("stage.client.bigbird.co.kr")).toBe(
      "https://stage.bigbird.co.kr",
    );
    expect(getInfluencerOrigin("localhost")).toBe(
      "https://stage.bigbird.co.kr",
    );
  });
});

describe("buildInfluencerPreviewUrl", () => {
  it("끝 슬래시가 있는 /detail 경로에 캠페인 코드와 미리보기 모드를 붙인다", () => {
    expect(
      buildInfluencerPreviewUrl(
        "PB-74650021227250",
        "stage.client.bigbird.co.kr",
      ),
    ).toBe(
      "https://stage.bigbird.co.kr/detail/?code=PB-74650021227250&previewMode=true",
    );
  });

  it("운영에서는 운영 주소로 만든다", () => {
    expect(
      buildInfluencerPreviewUrl("PB-74650021227250", "client.bigbird.co.kr"),
    ).toBe(
      "https://bigbird.co.kr/detail/?code=PB-74650021227250&previewMode=true",
    );
  });
});
