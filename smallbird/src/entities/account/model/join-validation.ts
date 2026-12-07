import { z } from "zod";

/**
 * Sign-up input validation. The server validates too; this runs first so users
 * do not learn about a failure only after submitting. The server verdict is final.
 */

export const ID_PATTERN = /^[A-Za-z0-9_.]{6,20}$/;
export const ID_DENYLIST = [
  "admin",
  "concepters",
  "biglink",
  "petplay",
  "celepick",
];
export const EMAIL_PATTERN =
  /^[0-9a-zA-Z]([-_.]?[0-9a-zA-Z])*@[0-9a-zA-Z]([-_.]?[0-9a-zA-Z])*\.[a-zA-Z]{2,}$/i;
/** 8-20 chars, no whitespace, with at least one digit, letter and special character. */
export const PASSWORD_PATTERN =
  /^(?!.*\s)(?=.{8,20}$)(?=.*[0-9])(?=.*[a-zA-Z])(?=.*[!@#$%&^/*\-+=?_{}()[\]]).*$/;

// 문구는 두지 않음. 판정 결과(boolean·코드)만 돌려주고, 화면이 자기 번역 키로 문구를 만듦.
export const idFormatSchema = z.string().regex(ID_PATTERN);
export const emailFormatSchema = z.string().regex(EMAIL_PATTERN);
export const passwordFormatSchema = z.string().regex(PASSWORD_PATTERN);

export function isValidIdFormat(id: string): boolean {
  return idFormatSchema.safeParse(id).success;
}

export function isDeniedId(id: string): boolean {
  return ID_DENYLIST.some((denied) => id.toLowerCase().includes(denied));
}

export function isValidEmailFormat(email: string): boolean {
  return emailFormatSchema.safeParse(email).success;
}

/**
 * 연속한 네 글자의 문자 코드 간격이 모두 같고 그 간격이 -1, 0, 1이면 true.
 * 같은 문자 4개(`aaaa`)와 4자 이상 연속 오름·내림(`abcd`, `4321`, `!"#$`)이 한 규칙으로 걸림.
 * 서버(member-be)와 같은 규칙이라 대소문자를 구분하고(`aAaA` 통과) 특수문자도 문자 코드로 봄.
 */
export function hasRepeatedOrContinuedRun(value: string): boolean {
  for (let index = 0; index + 3 < value.length; index++) {
    const step = value.charCodeAt(index) - value.charCodeAt(index + 1);
    if (step < -1 || step > 1) continue;
    const isSameStep = [1, 2].every(
      (offset) =>
        value.charCodeAt(index + offset) -
          value.charCodeAt(index + offset + 1) ===
        step,
    );
    if (isSameStep) return true;
  }
  return false;
}

/** 비밀번호 규칙 위반 종류. 화면이 자기 번역 키(`…Error.{code}`)로 문구를 만듦. */
export type PasswordErrorCode = "format" | "containsId" | "repeated";

/** Returns null when valid, otherwise which rule failed. */
export function getPasswordError(
  password: string,
  id: string,
): PasswordErrorCode | null {
  const format = passwordFormatSchema.safeParse(password);
  if (!format.success) return "format";
  if (id && password.includes(id)) return "containsId";
  if (hasRepeatedOrContinuedRun(password)) return "repeated";
  return null;
}

// --- Business information ---------------------------------------------------

/** 서버 기준: `http(s)://`는 선택, 점으로 이어진 도메인(끝 글자 부분 2자 이상) 뒤에 포트·경로·쿼리·해시, 공백 불가. */
const COMPANY_URL_PATTERN =
  /^(https?:\/\/)?([^\s./]+\.)+[a-z]{2,}(:\d+)?([/?#]\S*)?$/i;
/** 서버가 받는 최대 길이. 스킴을 붙인 값 기준이라 `normalizeCompanyUrl` 결과로 잼. */
const COMPANY_URL_MAX_LENGTH = 255;

/** Optional field: empty passes, otherwise the server's URL rule is applied. */
export const companyUrlSchema = z
  .string()
  .refine(
    (url) =>
      !url ||
      (COMPANY_URL_PATTERN.test(url) &&
        normalizeCompanyUrl(url).length <= COMPANY_URL_MAX_LENGTH),
  );

export function isValidCompanyUrl(url: string): boolean {
  return companyUrlSchema.safeParse(url).success;
}

export function normalizeCompanyUrl(url: string): string {
  if (!url || url.includes("http")) return url;
  return `http://${url}`;
}

/** Keeps digits only and truncates; for business number and phone inputs. */
export function digitsOnly(value: string, maxLength: number): string {
  return value.replace(/[^0-9]/g, "").slice(0, maxLength);
}

const MAILORDER_YEAR_LENGTH = 4;
const MAILORDER_SERIAL_MAX_LENGTH = 5;
const MAILORDER_SERIAL_MIN_LENGTH = 2;
const MAILORDER_REGION_MAX_LENGTH = 4;

/**
 * Joins the three mail-order business report inputs (year-region-serial) into one
 * string. Reports with an empty region really exist, so both shapes are built.
 */
export function buildMailorderNumber(
  parts: [string, string, string],
): string | null {
  const year = parts[0].slice(0, MAILORDER_YEAR_LENGTH);
  const serial = parts[2].slice(0, MAILORDER_SERIAL_MAX_LENGTH);
  const region = parts[1].trim();

  if (
    year.length !== MAILORDER_YEAR_LENGTH ||
    serial.length < MAILORDER_SERIAL_MIN_LENGTH ||
    serial.length > MAILORDER_SERIAL_MAX_LENGTH
  ) {
    return null;
  }
  if (region.length === 0) return `${year}-${serial}`;
  if (region.length <= MAILORDER_REGION_MAX_LENGTH) {
    return `${year}-${region}-${serial}`;
  }
  return null;
}

/** 서버가 받는 형식(2026-12-04 확인). GIF는 서버가 거부함. */
export const UPLOAD_EXTENSIONS = [
  "pdf",
  "jpg",
  "jpeg",
  "png",
  "bmp",
  "webp",
  "tiff",
  "tif",
  "heic",
  "heif",
  "svg",
  "avif",
];

export function isAllowedUploadExtension(filename: string): boolean {
  const extension = filename.split(".").pop()?.toLowerCase() ?? "";
  return UPLOAD_EXTENSIONS.includes(extension);
}

/** Duplicate-check state for id and email. */
export type CheckStatus = "idle" | "valid" | "wrong" | "possible" | "needCheck";

export interface FileSizeInfo {
  label: string;
  tooLarge: boolean;
}

const BYTES_PER_KB = 1024;
const BYTES_PER_MB = BYTES_PER_KB * 1024;
const MAX_UPLOAD_MB = 30;

/** Upload size label plus the over-30MB verdict. */
export function classifyFileSize(bytes: number): FileSizeInfo {
  if (bytes < BYTES_PER_KB) return { label: `${bytes}Bytes`, tooLarge: false };
  if (bytes < BYTES_PER_MB) {
    return { label: `${Math.round(bytes / BYTES_PER_KB)}KB`, tooLarge: false };
  }
  // 반올림한 MB가 아니라 바이트로 견줌. 30.4MB가 30MB로 반올림돼 통과하면 서버가 거절함.
  return {
    label: `${Math.round(bytes / BYTES_PER_MB)}MB`,
    tooLarge: bytes > MAX_UPLOAD_MB * BYTES_PER_MB,
  };
}
