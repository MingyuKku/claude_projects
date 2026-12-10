import {
  canProceedFromCompany,
  canProceedFromInfo,
  canSubmitTerms,
  resolveInputState,
  resolveSupportState,
} from "./gating";

import type { RegistrationCheckStatus } from "../model/types";

const validInfo = {
  id: "tester01",
  password: "abcd1234",
  passwordAgain: "abcd1234",
  idStatus: "possible" as const,
  passwordError: null,
};

describe("canProceedFromInfo", () => {
  it("passes when every field is filled, id is available and passwords match", () => {
    expect(canProceedFromInfo(validInfo)).toBe(true);
  });

  it.each([
    ["id not checked", { idStatus: "idle" as const }],
    ["id taken", { idStatus: "wrong" as const }],
    ["password rule violated", { passwordError: "bad" }],
    ["passwords differ", { passwordAgain: "other" }],
    ["confirmation empty", { passwordAgain: "" }],
    ["id empty", { id: "" }],
  ])("blocks when %s", (_name, patch) => {
    expect(canProceedFromInfo({ ...validInfo, ...patch })).toBe(false);
  });
});

describe("canProceedFromCompany", () => {
  const account = { email: "a@b.co", emailStatus: "possible" as const };
  const company = {
    companyName: "Acme",
    companyContact: "01012345678",
    companyRegistrationUploaded: true,
    companyRegistrationNumber: "1234567890",
    registrationStatus: "possible" as RegistrationCheckStatus,
  };

  it("passes with all required values and an available email", () => {
    expect(canProceedFromCompany(account, company)).toBe(true);
  });

  it("blocks without the business registration upload", () => {
    expect(
      canProceedFromCompany(account, {
        ...company,
        companyRegistrationUploaded: false,
      }),
    ).toBe(false);
  });

  it("blocks until the email duplicate check says possible", () => {
    expect(
      canProceedFromCompany({ ...account, emailStatus: "idle" }, company),
    ).toBe(false);
  });

  describe("business registration number check", () => {
    it("blocks a number shorter than 10 digits", () => {
      expect(
        canProceedFromCompany(account, {
          ...company,
          companyRegistrationNumber: "123456789",
        }),
      ).toBe(false);
    });

    it("blocks a number that is already registered", () => {
      expect(
        canProceedFromCompany(account, {
          ...company,
          registrationStatus: "duplicate",
        }),
      ).toBe(false);
    });

    // 10자리를 다 입력했으면 요청이 끝나기 전에 다음으로 넘어가지 않게 함.
    it("waits for the result once all 10 digits are entered", () => {
      expect(
        canProceedFromCompany(account, {
          ...company,
          registrationStatus: "idle",
        }),
      ).toBe(false);
    });

    it("does not block when the check could not be made", () => {
      expect(
        canProceedFromCompany(account, {
          ...company,
          registrationStatus: "failed",
        }),
      ).toBe(true);
    });
  });
});

describe("canSubmitTerms", () => {
  it("needs both required terms and a completed verification", () => {
    const terms = { service: true, privacy: true, marketing: false };
    expect(canSubmitTerms(terms, { certIdx: 3 })).toBe(true);
    expect(canSubmitTerms(terms, { certIdx: null })).toBe(false);
    expect(
      canSubmitTerms(
        { service: true, privacy: false, marketing: true },
        { certIdx: 3 },
      ),
    ).toBe(false);
  });
});

describe("field state helpers", () => {
  it("lets error win for borders and success win for message color", () => {
    expect(resolveInputState(true, true)).toBe("error");
    expect(resolveInputState(false, true)).toBe("success");
    expect(resolveInputState(false, false)).toBe("default");
    expect(resolveSupportState(true, true)).toBe("pass");
    expect(resolveSupportState(true, false)).toBe("error");
    expect(resolveSupportState(false, false)).toBe("default");
  });
});
