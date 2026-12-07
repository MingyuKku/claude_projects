import { tryit } from "radash";
import { useRef } from "react";

import { digitsOnly } from "@/entities/account";

import { checkRegistrationNumber } from "../api/join-api";
import {
  BUSINESS_NUMBER_DIGITS,
  REGISTRATION_CHECK_DEBOUNCE_MS,
} from "../model/constants";

import type { CompanyFields } from "../model/types";

const DUPLICATE_RESULT = 1;
const AVAILABLE_RESULT = -1;

interface UseRegistrationNumberCheckParams {
  companyRegistrationNumber: string;
  registrationStatus: CompanyFields["registrationStatus"];
  patchCompany: (patch: Partial<CompanyFields>) => void;
}

/** 사업자등록번호가 10자리가 되면 입력 멈춤 후 자동으로, 포커스 이탈 시 보충으로 중복확인을 맡음. */
export function useRegistrationNumberCheck({
  companyRegistrationNumber,
  registrationStatus,
  patchCompany,
}: UseRegistrationNumberCheckParams) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 늦게 도착한 이전 번호의 응답이 지금 입력을 덮어쓰지 않게 최신 값을 기억함.
  const latestNumber = useRef(companyRegistrationNumber);

  function cancelPendingCheck() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }

  async function runCheck(value: string) {
    const [error, response] = await tryit(checkRegistrationNumber)(value);
    if (latestNumber.current !== value) return;
    if (error) {
      // 확인하지 못해도 막지 않음. 같은 번호면 가입 요청에서 서버가 거절함.
      patchCompany({ registrationStatus: "failed" });
      return;
    }
    if (response.result === DUPLICATE_RESULT) {
      patchCompany({
        registrationStatus: "duplicate",
        registrationDuplicateIds: response.ids,
      });
      return;
    }
    patchCompany({
      registrationStatus:
        response.result === AVAILABLE_RESULT ? "possible" : "failed",
      registrationDuplicateIds: [],
    });
  }

  function changeNumber(rawValue: string) {
    const value = digitsOnly(rawValue, BUSINESS_NUMBER_DIGITS);
    latestNumber.current = value;
    patchCompany({
      companyRegistrationNumber: value,
      registrationStatus: "idle",
      registrationDuplicateIds: [],
    });

    cancelPendingCheck();
    if (value.length === BUSINESS_NUMBER_DIGITS) {
      timer.current = setTimeout(
        () => void runCheck(value),
        REGISTRATION_CHECK_DEBOUNCE_MS,
      );
    }
  }

  function blurNumber() {
    cancelPendingCheck();
    if (companyRegistrationNumber.length !== BUSINESS_NUMBER_DIGITS) return;
    // 입력 멈춤 확인이 이미 결과를 냈다면 다시 묻지 않음.
    if (registrationStatus !== "idle") return;
    void runCheck(companyRegistrationNumber);
  }

  return { changeNumber, blurNumber };
}
