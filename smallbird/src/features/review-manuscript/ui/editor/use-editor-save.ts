import { tryit } from "radash";
import { useRef, useState } from "react";
import { toast } from "sonner";

import {
  requestManuscriptRevision,
  saveManuscriptDraft,
  startManuscriptEditing,
} from "@/entities/campaign-progress";
import { isApiError } from "@/shared/api";
import { useTranslation } from "@/shared/i18n";

import { MediaResyncedError } from "../../model/use-media-draft";

import type { ManuscriptDraftInput } from "@/entities/campaign-progress";

interface UseEditorSaveInput {
  campaignIdx: number;
  manuscriptMapId: number;
  /** 이미 직권 수정을 시작한 회차인지(대화 응답 `editing`). 아니면 처음 저장할 때 시작함. */
  isEditing: boolean;
  /** 저장·요청 뒤 대화·목록을 다시 읽음(상태가 수정 중으로 바뀜). */
  onChanged: () => void;
  /** 본문 저장이 성공한 직후(수정 요청이 뒤에서 실패해도 저장된 값은 반영해야 함). */
  onPersisted: (draft: ManuscriptDraftInput) => void;
  /** 본문보다 먼저 저장할 것(사진·영상). 블로그는 올린 파일의 서버 주소로 본문을 고친 뒤 본문을 저장해야 함. */
  persistMedia: () => Promise<void>;
}

export type EditorSaveAction = "save" | "request";

/** 임시 저장·수정 요청. 둘 다 처음이면 직권 수정 시작(`PUT …/editing`)을 먼저 부름(v2와 같은 순서). */
export function useEditorSave({
  campaignIdx,
  manuscriptMapId,
  isEditing,
  onChanged,
  onPersisted,
  persistMedia,
}: UseEditorSaveInput) {
  const { t } = useTranslation("features/review-manuscript");
  const [pending, setPending] = useState<EditorSaveAction | null>(null);
  const isStarted = useRef(isEditing);

  /** 본문은 사진·영상을 저장한 뒤에 꺼냄(블로그 본문 이미지 주소가 서버 주소로 바뀐 뒤). */
  async function persist(
    getDraft: () => ManuscriptDraftInput | Promise<ManuscriptDraftInput>,
  ) {
    if (!isStarted.current) {
      await startManuscriptEditing(campaignIdx, manuscriptMapId);
      isStarted.current = true;
    }
    await persistMedia();
    const draft = await getDraft();
    await saveManuscriptDraft(campaignIdx, manuscriptMapId, draft);
    onPersisted(draft);
  }

  async function run(action: EditorSaveAction, task: () => Promise<void>) {
    setPending(action);
    const [error] = await tryit(task)();
    setPending(null);
    if (error) {
      // 409: 미신청·이미 결정된 회차 등. 화면을 다시 읽어 최신 상태를 보임.
      toast.error(
        t(
          error instanceof MediaResyncedError
            ? "editor.toast.mediaResynced"
            : isApiError(error) && error.status === 409
              ? "editor.toast.conflict"
              : "editor.toast.failed",
        ),
      );
      onChanged();
      return false;
    }
    onChanged();
    return true;
  }

  return {
    pending,
    save: (getDraft: () => ManuscriptDraftInput) =>
      run("save", () => persist(getDraft)),
    /** `getDraft`는 변경 표시를 칠한 요청본, `getClean`은 칠하기 전 본문. */
    request: (
      getDraft: () => Promise<ManuscriptDraftInput>,
      getClean: () => ManuscriptDraftInput,
    ) =>
      run("request", async () => {
        await persist(getDraft);
        const [error] = await tryit(requestManuscriptRevision)(
          campaignIdx,
          manuscriptMapId,
        );
        if (!error) return;
        // 요청이 실패하면 칠한 본문이 임시 저장본으로 남지 않게 되돌림. 다시 요청할 때 칠한 표시를 또 칠하게 됨.
        const clean = getClean();
        onPersisted(clean);
        await tryit(saveManuscriptDraft)(campaignIdx, manuscriptMapId, clean);
        throw error;
      }),
  };
}
