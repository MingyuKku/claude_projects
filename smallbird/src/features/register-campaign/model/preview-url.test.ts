import { buildInfluencerPreviewUrl, getInfluencerOrigin } from "./preview-url";

describe("getInfluencerOrigin", () => {
  it("운영 광고주 사이트(biz·옛 client)에서는 운영 인플루언서 사이트를 연다", () => {
    expect(getInfluencerOrigin("biz.bigbird.co.kr")).toBe(
      "https://bigbird.co.kr",
    );
    expect(getInfluencerOrigin("client.bigbird.co.kr")).toBe(
      "https://bigbird.co.kr",
    );
  });

  it("stage와 로컬에서는 stage 인플루언서 사이트를 연다", () => {
    expect(getInfluencerOrigin("stage.biz.bigbird.co.kr")).toBe(
      "https://stage.bigbird.co.kr",
    );
    expect(getInfluencerOrigin("stage.client.bigbird.co.kr")).toBe(
      "https://stage.bigbird.co.kr",
    );
    expect(getInfluencerOrigin("localhost")).toBe(
      "https://stage.bigbird.co.kr",
    );
  });
});

describe("getInfluencerOrigin 재정의", () => {
  it("지정한 주소가 있으면 호스트와 상관없이 그 주소를 쓴다", () => {
    expect(getInfluencerOrigin("localhost", "http://localhost:8090")).toBe(
      "http://localhost:8090",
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
      "https://stage.bigbird.co.kr/detail/?code=PB-74650021227250&previewMode=true&embed=true",
    );
  });

  it("로컬 개발에서 v2 개발 서버 주소를 지정하면 그 주소로 만든다", () => {
    expect(
      buildInfluencerPreviewUrl(
        "PB-74650021227250",
        "localhost",
        "http://localhost:8090",
      ),
    ).toBe(
      "http://localhost:8090/detail/?code=PB-74650021227250&previewMode=true&embed=true",
    );
  });

  it("운영에서는 운영 주소로 만든다", () => {
    expect(
      buildInfluencerPreviewUrl("PB-74650021227250", "client.bigbird.co.kr"),
    ).toBe(
      "https://bigbird.co.kr/detail/?code=PB-74650021227250&previewMode=true&embed=true",
    );
  });
});
