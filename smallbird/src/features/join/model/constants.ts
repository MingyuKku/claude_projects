import type { TermsFields } from "./types";

/** 가입은 5단계(인증·정보·회사·약관·완료)이고, 헤더 진행 바가 현재 위치를 보여 줌. */
const JOIN_STEP_COUNT = 5;

export const JOIN_STEP_PROGRESS = {
  cert: 1 / JOIN_STEP_COUNT,
  info: 2 / JOIN_STEP_COUNT,
  company: 3 / JOIN_STEP_COUNT,
  terms: 4 / JOIN_STEP_COUNT,
} as const;

/** 번역 키(`cert.notice.{key}`). */
export const CERT_INTRO_NOTICES = ["privacy", "passApp"] as const;

export const ACCOUNT_INPUT_MAX_LENGTH = 20;
export const COMPANY_NAME_MAX_LENGTH = 100;
export const CONTACT_MAX_DIGITS = 15;
export const EMAIL_MAX_LENGTH = 100;
export const BUSINESS_NUMBER_DIGITS = 10;
/** `/join/1`이 같은 사업자등록번호를 거절할 때 400대 본문 `reason`에 오는 값. */
export const DUPLICATE_REGISTRATION_REASON =
  "duplicate_company_registration_number";
/** `/join/1`이 비밀번호 규칙 위반으로 거절할 때 HTTP 200 본문 `reason`에 오는 값. */
export const INVALID_PASSWORD_REASON = "invalid password";
export const MAILORDER_YEAR_INDEX = 0;
export const MAILORDER_REGION_INDEX = 1;
export const MAILORDER_SERIAL_INDEX = 2;
export const MAILORDER_YEAR_DIGITS = 4;
export const MAILORDER_SERIAL_DIGITS = 5;
export const MAILORDER_REGION_MAX_LENGTH = 4;

/** 입력이 잠시 멈춘 뒤 중복확인을 보내, 포커스가 빠지기 전에 결과가 나오게 함. */
export const EMAIL_CHECK_DEBOUNCE_MS = 300;
export const REGISTRATION_CHECK_DEBOUNCE_MS = 300;

export const DEV_CERT_SKIP = {
  certIdx: 1,
  name: "테스트",
  phoneNumber: "01000000000",
} as const;

/** 라벨·제목은 번역 키(`terms.item.{key}.…`)에서, 본문은 `entities/terms`의 같은 이름 약관에서 가져옴. */
export interface TermsItem {
  key: keyof TermsFields;
}

export const TERMS_ITEMS: TermsItem[] = [
  { key: "service" },
  { key: "privacy" },
];
