import { useState } from "react";
import { toast } from "sonner";

import { approvePosting } from "@/entities/campaign-progress";
import { isApiError } from "@/shared/api";
import { useTranslation } from "@/shared/i18n";

import { ApproveDialog } from "./ApproveDialog";

import type { PostingRow } from "@/entities/campaign-progress";

const CONFLICT_STATUS = 409;

/** 완료 승인: 확인 창을 띄우고, 성공·409·실패 어느 쪽이든 목록을 다시 읽음. */
export function usePostingApprove(
  campaignIdx: number,
  onDone: () => void,
  /** 승인된 줄(성공·409). 다시 읽은 목록에서 빠져도(필터·쪽) 열린 화면이 승인 상태를 알게 함. */
  onApproved: (row: PostingRow) => void,
) {
  const { t } = useTranslation("features/confirm-posting");
  const [approving, setApproving] = useState<PostingRow | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function approve() {
    const postingMapIdx = approving?.postingMapIdx;
    if (postingMapIdx === null || postingMapIdx === undefined) return;
    setIsBusy(true);
    try {
      await approvePosting(campaignIdx, postingMapIdx);
      if (approving) onApproved(approving);
      toast(t("approve.done"));
    } catch (error) {
      const isConflict = isApiError(error) && error.status === CONFLICT_STATUS;
      // 409 = 이미 승인됨(되돌릴 수 없음)이라 열린 화면도 승인으로 둠.
      if (isConflict && approving) onApproved(approving);
      toast.error(t(isConflict ? "approve.conflict" : "approve.failed"));
    } finally {
      setApproving(null);
      setIsBusy(false);
      onDone();
    }
  }

  const dialog = (
    <ApproveDialog
      isOpen={approving !== null}
      isBusy={isBusy}
      onConfirm={() => void approve()}
      onClose={() => setApproving(null)}
    />
  );
  return { requestApprove: setApproving, dialog };
}
