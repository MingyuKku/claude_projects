import { formatScheduleOrDash } from "./format";

describe("formatScheduleOrDash", () => {
  it("시각이 있으면 분까지, 00:00(예전 날짜 값)이나 날짜만이면 날짜만", () => {
    expect(formatScheduleOrDash("2025-05-31T14:00:00")).toBe(
      "2025-05-31 14:00",
    );
    expect(formatScheduleOrDash("2025-05-31T00:00:00")).toBe("2025-05-31");
    expect(formatScheduleOrDash("2025-05-31")).toBe("2025-05-31");
    expect(formatScheduleOrDash(null)).toBe("-");
  });
});
