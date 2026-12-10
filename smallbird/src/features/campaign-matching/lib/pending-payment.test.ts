import { savePendingPayment, takePendingPayment } from "./pending-payment";

const CAMPAIGN_IDX = 20;

afterEach(() => sessionStorage.clear());

describe("pending-payment", () => {
  it("충전 직전 결제 대상을 남겼다가 한 번만 꺼낸다", () => {
    savePendingPayment(CAMPAIGN_IDX, [2, 3], { isFromChat: false });

    expect(takePendingPayment(CAMPAIGN_IDX)).toEqual({ pay: "2,3" });
    expect(takePendingPayment(CAMPAIGN_IDX)).toBeNull();
  });

  it("채팅에서 시작한 결제는 충전 뒤에도 채팅으로 돌아가게 표시를 함께 남긴다", () => {
    savePendingPayment(CAMPAIGN_IDX, [2], { isFromChat: true });

    expect(takePendingPayment(CAMPAIGN_IDX)).toEqual({
      pay: "2",
      from: "chat",
    });
  });

  it("다른 캠페인의 결제 대상은 꺼내지 않는다", () => {
    savePendingPayment(CAMPAIGN_IDX, [2], { isFromChat: false });

    expect(takePendingPayment(CAMPAIGN_IDX + 1)).toBeNull();
  });
});
