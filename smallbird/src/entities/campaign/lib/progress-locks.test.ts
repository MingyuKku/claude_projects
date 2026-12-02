import { getProgressLocks } from "./progress-locks";

describe("getProgressLocks", () => {
  it("진행 중이면 아무것도 막지 않음", () => {
    expect(
      getProgressLocks({ stage: "IN_PROGRESS", postEndPhase: "ACTIVE" }),
    ).toEqual({
      isNewActionClosed: false,
      isFinalEnded: false,
    });
  });

  it("후속 처리 기간은 신규 제안·결제만 막음", () => {
    expect(
      getProgressLocks({ stage: "ENDED", postEndPhase: "FOLLOW_UP" }),
    ).toEqual({
      isNewActionClosed: true,
      isFinalEnded: false,
    });
  });

  it("최종 종료는 모두 막음", () => {
    expect(
      getProgressLocks({ stage: "ENDED", postEndPhase: "FINAL_ENDED" }),
    ).toEqual({ isNewActionClosed: true, isFinalEnded: true });
  });

  it("단계 값이 없으면 종료 상태로 판단(예전과 같음)", () => {
    expect(getProgressLocks({ stage: "ENDED", postEndPhase: null })).toEqual({
      isNewActionClosed: true,
      isFinalEnded: true,
    });
    expect(getProgressLocks({ stage: "IN_PROGRESS" })).toEqual({
      isNewActionClosed: false,
      isFinalEnded: false,
    });
  });
});
