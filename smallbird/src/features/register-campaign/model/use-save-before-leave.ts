import { useEffect, useRef, useState } from "react";
import { useBlocker } from "react-router";

import { isBackToStatusState } from "@/entities/campaign";

import { hasUserChanges } from "./draft-saver";
import { useSaveResultHandler } from "./use-save-result-handler";
import { useDraftSaver, useRegisterWizardStoreApi } from "./wizard-context";

/**
 * 앱 안에서 작성 화면을 떠날 때의 저장. 헤더 "<"·브라우저 뒤로가기는 저장할지 알럿으로 묻고(기본 선택만 다르면 묻지 않고 나감), 그 밖의 이동(메뉴 등)은 묻지 않고 먼저 저장한 뒤 나감.
 * 저장이 토스트만 띄운 실패면 서버 장애에 갇히지 않게 그대로 나가고, 수정 불가 등 알럿으로 처리한 실패는 머묾.
 * 탭 닫기·새로고침·주소 직접 입력은 브라우저가 기다려 주지 않아 저장을 보장하지 못함.
 */
export function useSaveBeforeLeave() {
  const saver = useDraftSaver();
  const store = useRegisterWizardStoreApi();
  const handleFailedSave = useSaveResultHandler();
  const [isSaving, setIsSaving] = useState(false);
  // 막힌 이동이 뒤로가기인지는 막을 때만 알 수 있어 effect로 넘김.
  const isBackRef = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation, historyAction }) => {
      const isLeaving =
        currentLocation.pathname !== nextLocation.pathname &&
        !store.getState().isLeaveAllowed &&
        saver.hasChanges();
      if (!isLeaving) return false;
      const isBack =
        historyAction === "POP" || isBackToStatusState(nextLocation.state);
      if (isBack && !hasUserChanges(store.getState())) return false;
      isBackRef.current = isBack;
      return true;
    },
  );
  // blocker 객체와 실패 처리 함수는 렌더마다 새로 만들어져 effect가 다시 돌므로, 막힌 이동 하나를 한 번만 처리함.
  const isHandlingRef = useRef(false);

  useEffect(() => {
    // 저장이 끝나 이동을 정한 뒤에도 라우터가 상태를 바꾸기 전 렌더에서는 아직 막힘으로 보여, 막힘이 풀린 것을 본 뒤에 다시 받음.
    if (blocker.state !== "blocked") {
      isHandlingRef.current = false;
      if (store.getState().dialog === "leaveConfirm") {
        store.getState().closeDialog();
      }
      return;
    }
    if (isHandlingRef.current) return;
    isHandlingRef.current = true;
    if (isBackRef.current) {
      store.getState().openDialog("leaveConfirm");
      return;
    }
    // 헤더 "<"·브라우저 뒤로가기가 아닌 이동도 저장 중임을 알 수 있게 "다음"을 막고 aria-busy로 알림.
    store.getState().startPendingSave("leave");
    void saver.save().then((result) => {
      const canLeave = result.ok || handleFailedSave(result);
      if (canLeave) blocker.proceed();
      else blocker.reset();
      store.getState().endPendingSave("leave");
    });
  }, [blocker, saver, store, handleFailedSave]);

  async function saveAndLeave() {
    if (blocker.state !== "blocked" || isSaving) return;
    setIsSaving(true);
    store.getState().startPendingSave("leave");
    const result = await saver.save();
    const canLeave = result.ok || handleFailedSave(result);
    if (canLeave) blocker.proceed();
    else blocker.reset();
    store.getState().endPendingSave("leave");
    setIsSaving(false);
  }

  function leaveWithoutSaving() {
    if (blocker.state === "blocked" && !isSaving) blocker.proceed();
  }

  function stay() {
    if (blocker.state === "blocked" && !isSaving) blocker.reset();
  }

  return { isSaving, saveAndLeave, leaveWithoutSaving, stay };
}
