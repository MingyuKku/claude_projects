import { toast } from "sonner";

import { useTranslation } from "@/shared/i18n";

import { buildInfluencerPreviewUrl } from "./preview-url";
import { useSaveResultHandler } from "./use-save-result-handler";
import { useDraftSaver, useRegisterWizardStoreApi } from "./wizard-context";

/**
 * 5단계 "미리보기": 입력을 저장한 뒤 인플루언서 사이트의 상세 화면을 새 탭으로 연다.
 * 저장은 비동기라 끝난 뒤에 열면 팝업 차단에 걸리므로, 클릭 즉시 빈 탭을 열어 두고 저장이 끝나면 주소를 넣는다.
 */
export function useOpenPreview() {
  const { t } = useTranslation("features/register-campaign");
  const saver = useDraftSaver();
  const store = useRegisterWizardStoreApi();
  const handleFailedSave = useSaveResultHandler();

  return async function openPreview() {
    if (store.getState().pendingSave !== null) return;
    const previewWindow = window.open("", "_blank");
    if (!previewWindow) {
      toast.error(t("toast.previewBlocked"));
      return;
    }
    // 인플루언서 사이트가 이 창에 접근하지 못하게 함. 주소는 이 참조로 넣으므로 noopener 옵션은 못 씀.
    previewWindow.opener = null;

    store.getState().startPendingSave("preview");
    try {
      const result = await saver.save({ skipUnseenDefaults: true });
      if (!result.ok) {
        handleFailedSave(result);
        previewWindow.close();
        return;
      }
      previewWindow.location.href = buildInfluencerPreviewUrl(
        store.getState().campaignCode,
      );
    } finally {
      store.getState().endPendingSave("preview");
    }
  };
}
