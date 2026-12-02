import { useState } from "react";

import { ENV } from "@/shared/config/env";

import { buildInfluencerPreviewUrl } from "./preview-url";
import { useSaveResultHandler } from "./use-save-result-handler";
import { useDraftSaver, useRegisterWizardStoreApi } from "./wizard-context";

/**
 * 5단계 "미리보기": 입력을 저장한 뒤 인플루언서 사이트의 상세 화면을 모달 안 iframe 으로 보여 준다.
 * `previewUrl` 이 있으면 모달을 열고, `closePreview` 로 닫는다. 저장에 실패하면 열지 않는다.
 */
export function useOpenPreview() {
  const saver = useDraftSaver();
  const store = useRegisterWizardStoreApi();
  const handleFailedSave = useSaveResultHandler();
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  async function openPreview() {
    if (store.getState().pendingSave !== null) return;

    store.getState().startPendingSave("preview");
    try {
      const result = await saver.save({ skipUnseenDefaults: true });
      if (!result.ok) {
        handleFailedSave(result);
        return;
      }
      setPreviewUrl(
        buildInfluencerPreviewUrl(
          store.getState().campaignCode,
          undefined,
          ENV.influencerOrigin,
        ),
      );
    } finally {
      store.getState().endPendingSave("preview");
    }
  }

  return {
    previewUrl,
    openPreview,
    closePreview: () => setPreviewUrl(null),
  };
}
