import { digitsOnly } from "@/entities/account";

import {
  MAILORDER_REGION_MAX_LENGTH,
  MAILORDER_SERIAL_DIGITS,
  MAILORDER_SERIAL_INDEX,
  MAILORDER_YEAR_DIGITS,
  MAILORDER_YEAR_INDEX,
  NOT_HANGUL_OR_JAMO_PATTERN,
  NOT_HANGUL_SYLLABLE_PATTERN,
} from "../model/constants";

import type { MAILORDER_REGION_INDEX } from "../model/constants";

export type MailorderParts = [string, string, string];
export type MailorderIndex =
  | typeof MAILORDER_YEAR_INDEX
  | typeof MAILORDER_REGION_INDEX
  | typeof MAILORDER_SERIAL_INDEX;

export type MailorderDigitIndex = Exclude<
  MailorderIndex,
  typeof MAILORDER_REGION_INDEX
>;

const MAILORDER_DIGIT_LIMITS = {
  [MAILORDER_YEAR_INDEX]: MAILORDER_YEAR_DIGITS,
  [MAILORDER_SERIAL_INDEX]: MAILORDER_SERIAL_DIGITS,
} as const;

export function replaceMailorderPart(
  parts: MailorderParts,
  index: MailorderIndex,
  value: string,
): MailorderParts {
  const next: MailorderParts = [...parts];
  next[index] = value;
  return next;
}

/** 연도·일련번호는 자릿수만큼의 숫자만 남김. */
export function sanitizeMailorderPart(
  index: MailorderDigitIndex,
  value: string,
) {
  return digitsOnly(value, MAILORDER_DIGIT_LIMITS[index]);
}

/**
 * 지역 칸 입력 중: 영어·숫자·기호만 지우고 한글 음절과 자모는 남김. 조합 중간 상태를 지우면
 * 조합이 끊기므로(iOS 한글 키보드) 낱자는 입력이 끝난 뒤(`finalizeMailorderRegion`)에 정리함.
 */
export function filterMailorderRegionInput(value: string) {
  return value.replace(NOT_HANGUL_OR_JAMO_PATTERN, "");
}

/** 지역 칸 입력이 끝난 뒤: 조합형 자모를 음절로 합치고, 완성되지 않은 낱자를 지움. */
export function finalizeMailorderRegion(value: string) {
  return value
    .normalize("NFC")
    .replace(NOT_HANGUL_SYLLABLE_PATTERN, "")
    .slice(0, MAILORDER_REGION_MAX_LENGTH);
}
