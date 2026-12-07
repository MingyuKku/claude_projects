export const MAX_SEND_COUNT = 3;
export const AUTH_NUMBER_MAX_TRY = 3;

export const SECONDS_PER_MINUTE = 60;
/** 서버가 인증번호를 유효하게 두는 시간(3분). 이 값은 화면 카운트다운이고 만료 판정은 서버가 함. */
export const VERIFICATION_SECONDS = 180;

export const CERT_METHODS = [
  { key: "email", labelKey: "methodEmail" },
  { key: "phone", labelKey: "methodKakao" },
] as const;

/** 회원 백엔드(`/find/*`) 응답의 `result` 성공 값. */
export const RESULT_SUCCESS = "success";

/** 회원 백엔드가 에러 본문에 담아 주는 실패 사유. 값은 서버 계약. */
export const EMAIL_REASON = {
  authNumMismatch: "authNum missmatch",
  timeOut: "time out",
  requestExists: "request exists",
  breakTime: "break time",
  noResult: "no result",
  mailServerError: "mail server error",
  neverRequested: "never requested",
  // 휴대폰 찾기(`/find/*/sms`)에서만 오는 사유.
  smsFail: "sms fail",
  invalidName: "invalid name",
  invalidPhoneNumber: "invalid phone number",
} as const;
