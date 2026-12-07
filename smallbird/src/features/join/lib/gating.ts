import { BUSINESS_NUMBER_DIGITS } from "../model/constants";

import type { AccountFields, CompanyFields, TermsFields } from "../model/types";

export type FieldState = "default" | "error" | "success";

/** 오류가 성공보다 우선해 테두리 상태를 정함. */
export function resolveInputState(
  isError: boolean,
  isSuccess: boolean,
): FieldState {
  if (isError) return "error";
  if (isSuccess) return "success";
  return "default";
}

export type SupportState = "default" | "pass" | "error";

/** 성공이 오류보다 우선해 입력 아래 지원 문구의 상태를 정함. */
export function resolveSupportState(
  isError: boolean,
  isSuccess: boolean,
): SupportState {
  if (isSuccess) return "pass";
  if (isError) return "error";
  return "default";
}

interface InfoGateInput extends Pick<
  AccountFields,
  "id" | "password" | "passwordAgain" | "idStatus"
> {
  passwordError: string | null;
}

export function isPasswordAgainMatching(
  password: string,
  passwordAgain: string,
) {
  return passwordAgain !== "" && password === passwordAgain;
}

export function canProceedFromInfo(input: InfoGateInput) {
  return (
    Boolean(input.id && input.password && input.passwordAgain) &&
    input.idStatus === "possible" &&
    !input.passwordError &&
    isPasswordAgainMatching(input.password, input.passwordAgain)
  );
}

/**
 * 사업자등록번호 중복확인이 가입을 막는지. 중복이면 막고, 10자리를 다 입력했는데 결과가 아직
 * 없으면(요청 중) 결과를 기다림. 확인하지 못한 경우(`failed`)는 막지 않고 서버가 최종 판정함.
 */
function isRegistrationNumberBlocked(
  company: Pick<
    CompanyFields,
    "companyRegistrationNumber" | "registrationStatus"
  >,
) {
  if (company.registrationStatus === "duplicate") return true;
  return (
    company.registrationStatus === "idle" &&
    company.companyRegistrationNumber.length === BUSINESS_NUMBER_DIGITS
  );
}

export function canProceedFromCompany(
  account: Pick<AccountFields, "email" | "emailStatus">,
  company: Pick<
    CompanyFields,
    | "companyName"
    | "companyContact"
    | "companyRegistrationUploaded"
    | "companyRegistrationNumber"
    | "registrationStatus"
  >,
) {
  return Boolean(
    company.companyName &&
    company.companyContact &&
    company.companyRegistrationUploaded &&
    company.companyRegistrationNumber.length === BUSINESS_NUMBER_DIGITS &&
    !isRegistrationNumberBlocked(company) &&
    account.email &&
    account.emailStatus === "possible",
  );
}

export function canSubmitTerms(
  terms: TermsFields,
  account: Pick<AccountFields, "certIdx">,
) {
  return terms.service && terms.privacy && account.certIdx !== null;
}
