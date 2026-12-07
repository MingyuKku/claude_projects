import { tryit } from "radash";
import { useState } from "react";

import { joinSubmit } from "../api/join-api";
import {
  DUPLICATE_REGISTRATION_REASON,
  INVALID_PASSWORD_REASON,
} from "../model/constants";
import { readApiErrorReason } from "./api-error";

import type { JoinResult } from "../model/schema";
import type { JoinPayload, SnsTokenData } from "../model/types";

/** 방금 만든 계정(`id`·`password`)에 가입 전에 받은 SNS 신원을 연결하는 함수. */
export type SocialLinker = (
  link: SnsTokenData & { id: string; password: string },
) => Promise<unknown>;

interface UseSubmitJoinParams {
  payload: JoinPayload | null;
  tokenData: SnsTokenData | null;
  onLinkSocial?: SocialLinker;
  onJoined: () => void;
  /** 서버가 이미 가입된 사업자등록번호라며 거절했을 때. 회사 정보 단계로 돌려보내 안내함. */
  onDuplicateRegistrationNumber: () => void;
  /** 서버가 비밀번호 규칙 위반이라며 거절했을 때. 가입 정보 단계로 돌려보내 안내함. */
  onInvalidPassword: () => void;
}

type SucceededJoinResult = JoinResult & { userIdx: number };

function isJoinSucceeded(
  response: JoinResult,
): response is SucceededJoinResult {
  return response.result === "success" && Boolean(response.userIdx);
}

/** 회원가입 제출과, SNS로 들어온 경우의 계정 연동을 맡음. */
export function useSubmitJoin({
  payload,
  tokenData,
  onLinkSocial,
  onJoined,
  onDuplicateRegistrationNumber,
  onInvalidPassword,
}: UseSubmitJoinParams) {
  const [isJoinFailed, setIsJoinFailed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submit() {
    if (!payload) return;
    setIsJoinFailed(false);
    setIsSubmitting(true);

    const [error, response] = await tryit(joinSubmit)(payload);
    if (readApiErrorReason(error) === DUPLICATE_REGISTRATION_REASON) {
      setIsSubmitting(false);
      onDuplicateRegistrationNumber();
      return;
    }
    if (!error && response.reason === INVALID_PASSWORD_REASON) {
      setIsSubmitting(false);
      onInvalidPassword();
      return;
    }
    if (error || !isJoinSucceeded(response)) {
      setIsJoinFailed(true);
      setIsSubmitting(false);
      return;
    }
    if (tokenData && onLinkSocial) {
      // 계정은 이미 만들어졌으므로 SNS 연동이 실패해도 가입은 실패로 보지 않음. 계정 화면에서 나중에 연동할 수 있음.
      await tryit(onLinkSocial)({
        ...tokenData,
        id: payload.id,
        password: payload.pw,
      });
    }
    setIsSubmitting(false);
    onJoined();
  }

  return { isJoinFailed, isSubmitting, submit };
}
