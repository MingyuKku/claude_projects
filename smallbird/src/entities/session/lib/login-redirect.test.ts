import { ROUTES } from "@/shared/config";

import { buildLoginHref, readLoginRedirect } from "./login-redirect";

describe("buildLoginHref", () => {
  it("돌아올 주소를 쿼리와 함께 실어 로그인 주소를 만든다", () => {
    expect(buildLoginHref("/creators/manage?tab=folder#top")).toBe(
      `${ROUTES.login}?redirect=${encodeURIComponent("/creators/manage?tab=folder#top")}`,
    );
  });

  it("홈은 돌아올 곳으로 싣지 않는다", () => {
    expect(buildLoginHref(ROUTES.main)).toBe(ROUTES.login);
  });
});

describe("readLoginRedirect", () => {
  it("쿼리에 실린 앱 안 주소를 돌려준다", () => {
    expect(
      readLoginRedirect(
        `?redirect=${encodeURIComponent("/campaign?tab=active")}`,
      ),
    ).toBe("/campaign?tab=active");
  });

  it.each([
    ["쿼리 없음", ""],
    ["빈 값", "?redirect="],
    ["다른 사이트", "?redirect=https://evil.example/campaign"],
    ["프로토콜 생략 주소", "?redirect=//evil.example/campaign"],
    ["역슬래시 주소", "?redirect=/%5Cevil.example/campaign"],
    ["정규화하면 외부가 되는 주소", "?redirect=/.//evil.example/campaign"],
    ["스크립트", "?redirect=javascript:alert(1)"],
    ["상대 경로", "?redirect=campaign"],
  ])("%s이면 홈으로 보낸다", (_, search) => {
    expect(readLoginRedirect(search)).toBe(ROUTES.main);
  });
});
