import { ApiError } from "@/shared/api";

import {
  findPopupCode,
  breakTimeMessage,
  isValidEmail,
  mapFindError,
  readEmailData,
  readEmailReason,
} from "./find-error";

describe("isValidEmail", () => {
  it("accepts a well-formed address", () =>
    expect(isValidEmail("a@b.com")).toBe(true));
  it("rejects a malformed address", () =>
    expect(isValidEmail("nope")).toBe(false));
});

describe("breakTimeMessage", () => {
  it("shows seconds only under a minute", () =>
    expect(breakTimeMessage(45)).toEqual({
      code: "breakTimeSeconds",
      values: { seconds: 45 },
    }));
  it("shows minutes and seconds from a minute", () =>
    expect(breakTimeMessage(125)).toEqual({
      code: "breakTimeMinutes",
      values: { minutes: 2, seconds: 5 },
    }));
});

describe("mapFindError", () => {
  it("no result", () =>
    expect(mapFindError("no result")).toEqual({ code: "notFoundEmail" }));
  it("authNum missmatch is one line without a remaining count", () =>
    expect(mapFindError("authNum missmatch")).toEqual({
      code: "authMismatch",
    }));
  it("authNum missmatch appends the remaining count on a second line", () =>
    expect(mapFindError("authNum missmatch", { count: 2 })).toEqual({
      code: "authMismatchRemaining",
      values: { remaining: 2, max: 3 },
    }));
  it("time out", () =>
    expect(mapFindError("time out")).toEqual({ code: "timeOut" }));
  it("request exists", () =>
    expect(mapFindError("request exists")).toEqual({ code: "resendWait" }));

  it("break time reads both spellings", () => {
    expect(mapFindError("break time", { "remaining time": 90 })).toEqual({
      code: "breakTimeMinutes",
      values: { minutes: 1, seconds: 30 },
    });
    expect(mapFindError("break time", { "remaing time": 30 })).toEqual({
      code: "breakTimeSeconds",
      values: { seconds: 30 },
    });
  });

  it("falls back for an unknown reason", () =>
    expect(mapFindError("whatever")).toEqual({ code: "notFoundEmail" }));
});

describe("member backend error body", () => {
  it("reads the reason from message, reason or result", () => {
    expect(readEmailReason(new ApiError(400, { message: "time out" }))).toBe(
      "time out",
    );
    expect(readEmailReason(new ApiError(400, { reason: "break time" }))).toBe(
      "break time",
    );
    expect(readEmailReason(new ApiError(400, { result: "no result" }))).toBe(
      "no result",
    );
  });
  it("falls back to no result for non-API errors", () =>
    expect(readEmailReason(new Error("network"))).toBe("no result"));
  it("exposes the body as extra data", () =>
    expect(readEmailData(new ApiError(400, { count: 2 }))).toEqual({
      count: 2,
    }));
  it("keeps valid fields when another field has an unexpected shape", () =>
    expect(
      readEmailData(new ApiError(400, { count: "2", "remaining time": 30 })),
    ).toEqual({ count: undefined, "remaining time": 30 }));
});

describe("휴대폰 찾기 사유", () => {
  it("no result는 채널에 따라 이메일·휴대폰 문구로 갈린다", () => {
    expect(mapFindError("no result")).toEqual({ code: "notFoundEmail" });
    expect(mapFindError("no result", undefined, "phone")).toEqual({
      code: "notFoundPhone",
    });
  });

  it("sms fail과 형식 오류는 팝업 문구를 쓴다", () => {
    expect(findPopupCode("sms fail")).toBe("unknown");
    expect(findPopupCode("invalid name")).toBe("invalidParams");
    expect(findPopupCode("invalid phone number")).toBe("invalidParams");
    expect(findPopupCode("mail server error")).toBe("mailServerError");
  });

  it("인라인으로 보일 사유는 팝업 문구가 없다", () => {
    expect(findPopupCode("authNum missmatch")).toBeUndefined();
    expect(findPopupCode("no result")).toBeUndefined();
  });
});
