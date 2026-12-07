import { z } from "zod";

import { isApiError } from "@/shared/api";

import {
  AUTH_NUMBER_MAX_TRY,
  EMAIL_REASON,
  SECONDS_PER_MINUTE,
} from "../model/constants";

import type { FindMessage, FindMessageCode } from "../model/types";

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value);
}

/** 대기 시간 안내: 1분 미만은 초만, 그 이상은 분과 초를 보여 줌. */
export function breakTimeMessage(seconds: number): FindMessage {
  if (seconds < SECONDS_PER_MINUTE) {
    return { code: "breakTimeSeconds", values: { seconds } };
  }
  return {
    code: "breakTimeMinutes",
    values: {
      minutes: Math.floor(seconds / SECONDS_PER_MINUTE),
      seconds: seconds % SECONDS_PER_MINUTE,
    },
  };
}

/** 회원 백엔드가 `reason`과 함께 보내는 부가 필드. 키 이름은 서버 계약. */
// 확정되지 않은 서버 계약이라, 필드 하나가 어긋나도 나머지 필드는 살리도록 필드별로 버림.
const findErrorDataSchema = z.object({
  count: z.number().optional().catch(undefined),
  "remaining count": z.number().optional().catch(undefined),
  "remaining time": z.number().optional().catch(undefined),
  // 서버가 오타 철자로 보내는지 확인되지 않아 두 철자를 모두 읽음.
  "remaing time": z.number().optional().catch(undefined),
});
export type FindErrorData = z.infer<typeof findErrorDataSchema>;

export type FindChannel = "email" | "phone";

export function mapFindError(
  reason: string,
  data?: FindErrorData,
  channel: FindChannel = "email",
): FindMessage {
  switch (reason) {
    case EMAIL_REASON.authNumMismatch: {
      // 인증번호 입력란이 \n 기준으로 문구를 나누므로 남은 횟수는 둘째 줄에 둠.
      const remaining = data?.count ?? data?.["remaining count"];
      return remaining === undefined
        ? { code: "authMismatch" }
        : {
            code: "authMismatchRemaining",
            values: { remaining, max: AUTH_NUMBER_MAX_TRY },
          };
    }
    case EMAIL_REASON.timeOut:
      return { code: "timeOut" };
    case EMAIL_REASON.requestExists:
      return { code: "resendWait" };
    case EMAIL_REASON.breakTime: {
      const seconds = data?.["remaining time"] ?? data?.["remaing time"] ?? 0;
      return breakTimeMessage(seconds);
    }
    case EMAIL_REASON.noResult:
    default:
      return { code: channel === "phone" ? "notFoundPhone" : "notFoundEmail" };
  }
}

/** 폼 아래 문구가 아니라 별도 안내 팝업으로 보여 줄 사유와 그 문구. */
const POPUP_REASON_CODES: Record<string, FindMessageCode> = {
  [EMAIL_REASON.mailServerError]: "mailServerError",
  [EMAIL_REASON.smsFail]: "unknown",
  // 입력 단계에서 막으므로 서버 검사에 걸리는 건 예외 상황임.
  [EMAIL_REASON.invalidName]: "invalidParams",
  [EMAIL_REASON.invalidPhoneNumber]: "invalidParams",
};

export function findPopupCode(reason: string): FindMessageCode | undefined {
  return POPUP_REASON_CODES[reason];
}

const errorRecordSchema = z.record(z.string(), z.unknown());

// ─── 회원 백엔드 에러 본문 ───────────────────────────────────────────────

const FALLBACK_EMAIL_REASON = EMAIL_REASON.noResult;

function readErrorBody(error: unknown): Record<string, unknown> | undefined {
  if (!isApiError(error)) return undefined;
  const parsed = errorRecordSchema.safeParse(error.data);
  return parsed.success ? parsed.data : undefined;
}

/** 회원 백엔드는 실패 사유를 세 필드 중 하나에 담아 보냄. */
export function readEmailReason(error: unknown): string {
  const body = readErrorBody(error);
  const candidate = body?.message ?? body?.reason ?? body?.result;
  return typeof candidate === "string" ? candidate : FALLBACK_EMAIL_REASON;
}

export function readEmailData(error: unknown): FindErrorData | undefined {
  const parsed = findErrorDataSchema.safeParse(readErrorBody(error));
  return parsed.success ? parsed.data : undefined;
}
