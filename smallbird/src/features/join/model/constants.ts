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
/**
 * 지역 칸 입력 중에 거르는 문자. 한글 음절뿐 아니라 조합 중간 상태인 자모(호환·조합형·확장)도 통과시킨다.
 * iOS 한글 키보드는 글자를 지웠다 다시 넣는 방식이라, 음절만 허용하면 첫 자음이 지워져 입력할 수 없다.
 */
export const NOT_HANGUL_OR_JAMO_PATTERN =
  /[^\u1100-\u11FF\u3130-\u318F\uA960-\uA97F\uAC00-\uD7A3\uD7B0-\uD7FF]/g;
/** 지역 칸 입력이 끝난 뒤 남기는 문자: 완성된 한글 음절만. */
export const NOT_HANGUL_SYLLABLE_PATTERN = /[^가-힣]/g;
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
/** 전문(약관 본문)이 있는 항목의 키. */
export type TermsDocumentKey = "service" | "privacy";

/** 마케팅 동의는 약관 본문이 없어 체크만 하고 "보기"를 두지 않음. */
export type TermsItem =
  | { key: TermsDocumentKey; hasDocument: true }
  | { key: Exclude<keyof TermsFields, TermsDocumentKey>; hasDocument: false };

export const TERMS_ITEMS: TermsItem[] = [
  { key: "service", hasDocument: true },
  { key: "privacy", hasDocument: true },
  { key: "marketing", hasDocument: false },
];
