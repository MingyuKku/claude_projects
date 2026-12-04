import { describe, expect, it } from "vitest";

import { getCountryFlagUrl } from "./country-flag";

describe("getCountryFlagUrl", () => {
  it("두 글자 국가 코드면 국기 주소, 아니면 null", () => {
    expect(getCountryFlagUrl("KR")).toMatch(/kr\.svg/);
    expect(getCountryFlagUrl("us")).toMatch(/us\.svg/);
    expect(getCountryFlagUrl("zh-Hant")).toBeNull();
    expect(getCountryFlagUrl("qq")).toBeNull();
  });
});
