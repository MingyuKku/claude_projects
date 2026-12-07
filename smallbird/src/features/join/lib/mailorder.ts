import { digitsOnly } from "@/entities/account";

import {
  MAILORDER_SERIAL_DIGITS,
  MAILORDER_SERIAL_INDEX,
  MAILORDER_YEAR_DIGITS,
  MAILORDER_YEAR_INDEX,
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
