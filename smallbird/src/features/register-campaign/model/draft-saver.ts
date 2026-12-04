import { isEqual, tryit } from "radash";

import { saveCampaignStep } from "@/entities/campaign";
import { readApiErrorReason } from "@/shared/api";

import { applyDraftDefaults } from "./draft-defaults";
import { uploadPendingIntroMedia } from "./pending-media";
import { getRegisterSteps } from "./steps";
import { isStepChanged } from "./store";

import type { RegisterWizardState, RegisterWizardStoreApi } from "./store";
import type { CampaignDraftStep } from "@/entities/campaign";

// 단계별 저장(A-5.x). 바뀐 단계만 한 번에 하나씩 보내고, 보내는 동안 생긴 변경은 끝난 뒤 이어서 보냄(스펙 §3 저장).

export type SaveResult =
  | { ok: true }
  | {
      ok: false;
      reason: string | undefined;
      /** 5단계 파일 올리기에서 실패함. 형식·용량 안내 문구를 고르려고 구분함. */
      isUploadFailure?: boolean;
    };

/** 유형을 바꾸면 서버가 비우는 단계(A-5.1). */
const STEPS_CLEARED_BY_TYPE_CHANGE: readonly CampaignDraftStep[] = [
  "product",
  "creator",
  "addOns",
  "intro",
  "conditions",
];

/**
 * 보낼 단계: 이 캠페인 유형에 있는 단계 중 마지막으로 저장한 값과 달라진 단계. 정책 동의는 결제 요청에 실어 보내므로
 * 뺌. 없는 단계(브랜드형의 공동구매 조건, 공구형의 진행 조건)는 서버가 거절하거나 받지 않는 값이라 보내지 않음.
 */
export function getChangedSteps(
  state: Pick<
    RegisterWizardState,
    "draft" | "savedDraft" | "serviceType" | "productType"
  >,
): CampaignDraftStep[] {
  return getRegisterSteps(state.serviceType, state.productType).flatMap(
    ({ draftStep }) => {
      if (draftStep === null || draftStep === "policy") return [];
      return isStepChanged(state, draftStep) ? [draftStep] : [];
    },
  );
}

/**
 * 사용자가 바꾼 단계가 있는지. 진입할 때 채운 기본 선택(캠페인 유형)만 저장한 값과 다르면 바꾼 것으로 보지 않음.
 * 캠페인은 개설할 때 이미 만들어져, 기본 선택을 저장하지 않고 떠나도 다음 진입 때 다시 채워짐.
 */
export function hasUserChanges(state: Parameters<typeof getChangedSteps>[0]) {
  const savedWithDefaults = applyDraftDefaults(state.savedDraft);
  return getChangedSteps(state).some(
    (step) => !isEqual(state.draft[step], savedWithDefaults[step]),
  );
}

export interface DraftSaver {
  save: () => Promise<SaveResult>;
  hasChanges: () => boolean;
}

/**
 * 저장한 뒤 상세를 다시 읽지 않음. 작성 중 원본은 store이고, 상세 캐시로 그리는 화면(작성 화면·등록 내역)은 들어올 때마다
 * loader가 새로 읽으므로 작성 화면의 상세 캐시는 저장 전 값일 수 있음(초안 값은 store에서 읽음).
 */
export function createDraftSaver(store: RegisterWizardStoreApi): DraftSaver {
  let queue: Promise<SaveResult> = Promise.resolve({ ok: true });

  async function saveChangedSteps(): Promise<SaveResult> {
    for (;;) {
      let state = store.getState();
      const [step] = getChangedSteps(state);
      if (!step) break;
      if (step === "intro") {
        const uploaded = await uploadPendingIntroMedia(store);
        if (!uploaded.ok) return { ...uploaded, isUploadFailure: true };
        // 올리는 사이 파일을 지워 저장할 것이 없어졌을 수 있어 다시 판단함.
        if (!isStepChanged(store.getState(), step)) continue;
        state = store.getState();
      }
      const snapshot = state.draft;
      const isTypeChanged =
        step === "info" &&
        state.savedDraft.info.campaignType !== null &&
        state.savedDraft.info.campaignType !== snapshot.info.campaignType;
      const [error] = await tryit(saveCampaignStep)(
        state.campaignIdx,
        step,
        snapshot,
      );
      if (error) return { ok: false, reason: readApiErrorReason(error) };
      store.getState().markSaved(step, snapshot[step]);
      if (isTypeChanged) {
        store.getState().markServerCleared(STEPS_CLEARED_BY_TYPE_CHANGE);
      }
    }
    return { ok: true };
  }

  return {
    save: () => {
      const run = () => saveChangedSteps();
      queue = queue.then(run, run);
      return queue;
    },
    hasChanges: () => getChangedSteps(store.getState()).length > 0,
  };
}
