import { isLockedInRevision } from "./revision";

describe("isLockedInRevision", () => {
  it("결제 금액에 영향을 주는 부가서비스 단계는 잠근다", () => {
    expect(isLockedInRevision("add-ons")).toBe(true);
  });

  it("정책 동의를 다시 받는 단계(7·8단계)는 잠그지 않는다", () => {
    expect(isLockedInRevision("policy")).toBe(false);
    expect(isLockedInRevision("payment")).toBe(false);
  });
});
