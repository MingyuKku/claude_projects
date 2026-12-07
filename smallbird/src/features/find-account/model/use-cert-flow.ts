import { tryit } from "radash";
import { useState } from "react";

import { useCountdown } from "@/shared/lib";

import {
  findPopupCode,
  mapFindError,
  readEmailData,
  readEmailReason,
} from "../lib/find-error";
import {
  EMAIL_REASON,
  MAX_SEND_COUNT,
  VERIFICATION_SECONDS,
} from "./constants";

import type { FindErrorData } from "../lib/find-error";
import type { FindMessage } from "./types";

export type CertMethod = "email" | "phone";

export interface CertMessage {
  content: FindMessage;
  tone: "positive" | "negative";
}

export type CertFlow = ReturnType<typeof useCertFlow>;

/**
 * 아이디·비밀번호 찾기가 공유하는 상태 머신. 둘 다 이름과 연락처를 받아
 * 인증번호를 보내고 확인하며, 무엇을 조회하느냐만 다름.
 */
export function useCertFlow() {
  const [method, setMethod] = useState<CertMethod | null>(null);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [isCertSent, setIsCertSent] = useState(false);
  const [message, setMessage] = useState<CertMessage | null>(null);
  const [isResendPopupOpen, setIsResendPopupOpen] = useState(false);
  const [alertMessage, setAlertMessage] = useState<FindMessage | null>(null);
  // 더블클릭이 발송 요청을 겹쳐 남은 발송 횟수를 소모하는 것을 막음.
  const [isSending, setIsSending] = useState(false);
  const countdown = useCountdown();

  const isEmailMethod = method === "email";
  const contact = isEmailMethod ? email : phone;
  const channel = isEmailMethod ? "email" : "phone";

  function changeContact(value: string) {
    if (isEmailMethod) setEmail(value);
    else setPhone(value);
  }

  function closeResendPopup() {
    setIsResendPopupOpen(false);
  }

  function dismissAlert() {
    setAlertMessage(null);
  }

  function showInvalidEmail() {
    setMessage({ content: { code: "invalidEmail" }, tone: "negative" });
  }

  function alertRequestAgain() {
    setAlertMessage({ code: "requestAgain" });
  }

  /** 발송 성공을 반영함. 남은 횟수는 재발송일 때만 안내함. */
  function markSent(
    sentCode: "emailSent" | "kakaoSent",
    resentCode: "emailResent" | "kakaoResent",
    remainCount?: number,
  ) {
    countdown.start(VERIFICATION_SECONDS);
    setMessage({
      content:
        isCertSent && typeof remainCount === "number"
          ? {
              code: resentCode,
              values: { remaining: remainCount, max: MAX_SEND_COUNT },
            }
          : { code: sentCode },
      tone: "positive",
    });
    setIsCertSent(true);
  }

  function markEmailSent(remainCount?: number) {
    markSent("emailSent", "emailResent", remainCount);
  }

  function markKakaoSent(remainCount?: number) {
    markSent("kakaoSent", "kakaoResent", remainCount);
  }

  /** 발송 실패 사유를 보여 줌. 재발송 제한은 전용 팝업, 서버 장애류는 안내 팝업, 나머지는 인라인. */
  function showSendReason(reason: string, data?: FindErrorData) {
    const popupCode = findPopupCode(reason);
    if (popupCode) {
      setAlertMessage({ code: popupCode });
      return;
    }
    if (reason === EMAIL_REASON.requestExists) {
      setIsResendPopupOpen(true);
      return;
    }
    setMessage({
      content: mapFindError(reason, data, channel),
      tone: "negative",
    });
  }

  function showSendError(error: unknown) {
    showSendReason(readEmailReason(error), readEmailData(error));
  }

  /** HTTP 200으로 온 실패(`sms fail`). 사유가 없으면 일반 안내 팝업으로 보여 줌. */
  function showSendFailure(reason?: string) {
    if (reason === undefined) {
      setAlertMessage({ code: "unknown" });
      return;
    }
    showSendReason(reason);
  }

  /** 인증번호 확인 실패: 발송 이력이 없으면 팝업으로 재요청을 안내하고, 나머지는 인라인. */
  function showVerifyReason(reason: string, data?: FindErrorData) {
    if (reason === EMAIL_REASON.neverRequested) {
      alertRequestAgain();
      return;
    }
    const popupCode = findPopupCode(reason);
    if (popupCode) {
      setAlertMessage({ code: popupCode });
      return;
    }
    setMessage({
      content: mapFindError(reason, data, channel),
      tone: "negative",
    });
  }

  function showVerifyError(error: unknown) {
    showVerifyReason(readEmailReason(error), readEmailData(error));
  }

  function showVerifyFailure(reason?: string) {
    if (reason === undefined) {
      setAlertMessage({ code: "unknown" });
      return;
    }
    showVerifyReason(reason);
  }

  function reset() {
    setMethod(null);
    setIsCertSent(false);
    setMessage(null);
    setEmail("");
    setPhone("");
    setIsResendPopupOpen(false);
    countdown.stop();
  }

  /** 발송 버튼과 Enter의 공통 진입점. 요청 중이면 무시하고, 이전 안내 문구와 팝업을 닫고 시작함. */
  async function runSend(send: () => Promise<void>) {
    if (isSending) return;
    setIsSending(true);
    setMessage(null);
    setIsResendPopupOpen(false);
    await tryit(send)();
    setIsSending(false);
  }

  /**
   * 안내 문구를 지우고 카운트다운이 끝났는지 확인해, 확인을 이어가도 되면 true를
   * 돌려줌. 만료됐으면 문구를 남기고 false. 이는 UX 보호일 뿐 실제 만료는 서버가 판정함.
   */
  function clearMessageAndCheckNotExpired() {
    setMessage(null);
    if (countdown.isExpired()) {
      setMessage({ content: { code: "timeOut" }, tone: "negative" });
      return false;
    }
    return true;
  }

  return {
    method,
    isEmailMethod,
    contact,
    isCertSent,
    message,
    isResendPopupOpen,
    alertMessage,
    isSending,
    countdown,
    selectMethod: setMethod,
    changeContact,
    closeResendPopup,
    dismissAlert,
    showInvalidEmail,
    alertRequestAgain,
    markEmailSent,
    markKakaoSent,
    showSendError,
    showSendFailure,
    showVerifyError,
    showVerifyFailure,
    reset,
    runSend,
    clearMessageAndCheckNotExpired,
  };
}
