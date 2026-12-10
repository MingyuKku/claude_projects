import { getMatchingPaymentSearch } from "./use-matching-params";

describe("getMatchingPaymentSearch", () => {
  it("결제할 제안을 쉼표로 이어 pay 쿼리로 만든다", () => {
    expect(getMatchingPaymentSearch([2, 3])).toBe("?pay=2%2C3");
  });

  it("채팅에서 시작한 결제는 from=chat을 덧붙인다", () => {
    expect(getMatchingPaymentSearch([2], { isFromChat: true })).toBe(
      "?pay=2&from=chat",
    );
  });
});
