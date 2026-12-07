import { memberApi } from "@/shared/api";

import {
  idEmailSend,
  idEmailVerify,
  idSmsSend,
  idSmsVerify,
  pwEmailSend,
  pwSmsSend,
  pwSmsVerify,
} from "./find-api";

vi.mock("@/shared/api", () => ({
  memberApi: { post: vi.fn() },
  serverApi: { post: vi.fn() },
}));

const memberPost = vi.mocked(memberApi.post);

beforeEach(() => {
  memberPost.mockReset();
  memberPost.mockResolvedValue({ result: "success" });
});

describe("email verification - member backend", () => {
  it("idEmailSend adds serviceIdx as a string", async () => {
    await idEmailSend("김시영", "test@example.com");
    expect(memberPost).toHaveBeenCalledWith("/find/id/email", {
      name: "김시영",
      email: "test@example.com",
      serviceIdx: "1",
    });
  });

  it("idEmailVerify sends the auth number", async () => {
    await idEmailVerify("김시영", "test@example.com", "999999");
    expect(memberPost).toHaveBeenCalledWith("/find/id/email/auth", {
      name: "김시영",
      email: "test@example.com",
      authNumber: "999999",
      serviceIdx: "1",
    });
  });

  it("pwEmailSend sends the registered id", async () => {
    await pwEmailSend("biglinkai", "김시영", "test@example.com");
    expect(memberPost).toHaveBeenCalledWith("/find/pw/email", {
      id: "biglinkai",
      name: "김시영",
      email: "test@example.com",
      serviceIdx: "1",
    });
  });
});

describe("phone verification - member backend (/find/*/sms)", () => {
  it("idSmsSend sends name and phoneNumber with a string serviceIdx", async () => {
    memberPost.mockResolvedValue({
      result: "success",
      message: "send",
      count: 3,
    });
    const result = await idSmsSend("홍길동", "01012345678");
    expect(memberPost).toHaveBeenCalledWith("/find/id/sms", {
      name: "홍길동",
      phoneNumber: "01012345678",
      serviceIdx: "1",
    });
    expect(result).toEqual({ result: "success", message: "send", count: 3 });
  });

  it("idSmsVerify sends authNumber and returns the found id", async () => {
    memberPost.mockResolvedValue({ result: "success", id: "hong123" });
    const result = await idSmsVerify("홍길동", "01012345678", "123456");
    expect(memberPost).toHaveBeenCalledWith("/find/id/sms/auth", {
      name: "홍길동",
      phoneNumber: "01012345678",
      authNumber: "123456",
      serviceIdx: "1",
    });
    expect(result.id).toBe("hong123");
  });

  it("pwSmsSend sends the registered id", async () => {
    await pwSmsSend("hong123", "홍길동", "01012345678");
    expect(memberPost).toHaveBeenCalledWith("/find/pw/sms", {
      id: "hong123",
      name: "홍길동",
      phoneNumber: "01012345678",
      serviceIdx: "1",
    });
  });

  // `sms fail`은 HTTP 200으로 오므로 호출부가 result로 판정할 수 있게 message까지 읽어야 함.
  it("pwSmsSend keeps the failure message that arrives with HTTP 200", async () => {
    memberPost.mockResolvedValue({ result: "fail", message: "sms fail" });
    const result = await pwSmsSend("hong123", "홍길동", "01012345678");
    expect(result).toEqual({ result: "fail", message: "sms fail" });
  });

  it("pwSmsVerify sends id, authNumber and keeps the change url", async () => {
    memberPost.mockResolvedValue({
      result: "success",
      url: "https://example.test/change?ei=a&ect=b&service=1",
    });
    const result = await pwSmsVerify(
      "hong123",
      "홍길동",
      "01012345678",
      "123456",
    );
    expect(memberPost).toHaveBeenCalledWith("/find/pw/sms/auth", {
      id: "hong123",
      name: "홍길동",
      phoneNumber: "01012345678",
      authNumber: "123456",
      serviceIdx: "1",
    });
    expect(result.url).toContain("/change");
  });
});
