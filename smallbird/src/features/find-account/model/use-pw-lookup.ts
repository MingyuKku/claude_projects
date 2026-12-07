import { tryit } from "radash";
import { useState } from "react";
import { useNavigate } from "react-router";

import { ROUTES } from "@/shared/config";

import { pwEmailSend, pwSmsSend, pwSmsVerify } from "../api/find-api";
import { isValidEmail } from "../lib/find-error";
import { RESULT_SUCCESS } from "./constants";

import type { CertFlow } from "./use-cert-flow";

/** 비밀번호 찾기의 인증번호 발송·확인과 본인 확인 완료 상태를 맡음. */
export function usePwLookup(flow: CertFlow, id: string, name: string) {
  const navigate = useNavigate();
  const [isVerified, setIsVerified] = useState(false);

  // 이메일 경로에는 인증번호 단계가 없음. 재설정 링크를 메일로 보내고,
  // 다음 화면은 메일함을 확인하라고만 안내함.
  async function handleSendEmailLink() {
    if (!isValidEmail(flow.contact)) {
      flow.showInvalidEmail();
      return;
    }
    const [error, response] = await tryit(pwEmailSend)(id, name, flow.contact);
    if (error) {
      flow.showSendError(error);
      return;
    }
    if (response.result === RESULT_SUCCESS) void navigate(ROUTES.findEmailSent);
  }

  async function handleSendPhoneCode() {
    const [error, response] = await tryit(pwSmsSend)(id, name, flow.contact);
    if (error) {
      flow.showSendError(error);
      return;
    }
    if (response.result !== RESULT_SUCCESS) {
      flow.showSendFailure(response.message);
      return;
    }
    flow.markKakaoSent(response.count);
  }

  function handleSendCode() {
    void flow.runSend(async () => {
      if (flow.isEmailMethod) {
        await handleSendEmailLink();
        return;
      }
      await handleSendPhoneCode();
    });
  }

  async function handleVerifyCode(code: string) {
    if (!flow.clearMessageAndCheckNotExpired()) return;
    const [error, response] = await tryit(pwSmsVerify)(
      id,
      name,
      flow.contact,
      code,
    );
    if (error) {
      flow.showVerifyError(error);
      return;
    }
    if (response.result !== RESULT_SUCCESS) {
      flow.showVerifyFailure(response.message);
      return;
    }
    flow.countdown.stop();
    // 응답의 변경 주소(`url`)는 쓰지 않음. 인증이 성공하면 변경 권한이 세션에 저장되므로
    // `/changePw`는 쿠키 세션만으로 변경함.
    setIsVerified(true);
  }

  return { isVerified, handleSendCode, handleVerifyCode };
}
