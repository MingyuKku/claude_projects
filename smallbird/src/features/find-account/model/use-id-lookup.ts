import { tryit } from "radash";
import { useState } from "react";

import {
  idEmailSend,
  idEmailVerify,
  idSmsSend,
  idSmsVerify,
} from "../api/find-api";
import { isValidEmail } from "../lib/find-error";
import { RESULT_SUCCESS } from "./constants";

import type { FindResponse } from "./schemas";
import type { CertFlow } from "./use-cert-flow";

/** 일치하는 계정이 여럿이면 `ids` 전체를, 아니면 첫 계정 `id` 하나를 돌려줌. */
function readFoundIds(response: FindResponse): string[] {
  if (response.ids?.length) return response.ids;
  return response.id ? [response.id] : [];
}

/** 아이디 찾기의 인증번호 발송·확인과 조회된 아이디 상태를 맡음. */
export function useIdLookup(flow: CertFlow, name: string) {
  const [foundIds, setFoundIds] = useState<string[]>([]);

  async function handleSendEmailCode() {
    if (!isValidEmail(flow.contact)) {
      flow.showInvalidEmail();
      return;
    }
    const [error, response] = await tryit(idEmailSend)(name, flow.contact);
    if (error) {
      flow.showSendError(error);
      return;
    }
    if (response.result !== RESULT_SUCCESS) return;
    flow.markEmailSent(response.count);
  }

  async function handleSendPhoneCode() {
    const [error, response] = await tryit(idSmsSend)(name, flow.contact);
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
        await handleSendEmailCode();
        return;
      }
      await handleSendPhoneCode();
    });
  }

  async function handleVerifyCode(code: string) {
    if (!flow.clearMessageAndCheckNotExpired()) return;
    const verify = flow.isEmailMethod ? idEmailVerify : idSmsVerify;
    const [error, response] = await tryit(verify)(name, flow.contact, code);
    if (error) {
      flow.showVerifyError(error);
      return;
    }
    const ids = readFoundIds(response);
    if (response.result !== RESULT_SUCCESS || ids.length === 0) {
      flow.showVerifyFailure(response.message);
      return;
    }
    flow.countdown.stop();
    setFoundIds(ids);
  }

  return { foundIds, handleSendCode, handleVerifyCode };
}
