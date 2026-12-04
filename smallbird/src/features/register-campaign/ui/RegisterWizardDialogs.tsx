import { useNavigate } from "react-router";

import { getCampaignDetailPath } from "@/entities/campaign";
import { useTranslation } from "@/shared/i18n";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/ui/alert-dialog";
import { Button } from "@/shared/ui/button";

import { useRegisterWizardStore } from "../model/wizard-context";

import type { useSaveBeforeLeave } from "../model/use-save-before-leave";

interface RegisterWizardDialogsProps {
  leave: ReturnType<typeof useSaveBeforeLeave>;
}

// 마법사 공통 알럿.
// - 필수 항목 미입력(1단계 "다음", 시안 13320:115538): "확인"으로 닫기만 함(디자인 확답 D-11).
// - 수정할 수 없는 상태(저장이 `NOT_EDITABLE`로 막힘, 문구는 스펙 §6 확정 대기 초안): "확인"으로 등록 내역으로 감(D-11).
// - 작성 화면 떠나기(헤더 "<"·브라우저 뒤로가기): 시안이 없어 기존 알럿 스타일로 "저장"·"나가기"·"취소"를 둠.
export function RegisterWizardDialogs({ leave }: RegisterWizardDialogsProps) {
  const { t } = useTranslation("features/register-campaign");
  const { t: tCommon } = useTranslation();
  const navigate = useNavigate();
  const dialog = useRegisterWizardStore((state) => state.dialog);
  const campaignIdx = useRegisterWizardStore((state) => state.campaignIdx);
  const isDemo = useRegisterWizardStore((state) => state.isDemo);
  const closeDialog = useRegisterWizardStore((state) => state.closeDialog);
  const allowLeave = useRegisterWizardStore((state) => state.allowLeave);

  function handleConfirmNotEditable() {
    closeDialog();
    allowLeave();
    void navigate(getCampaignDetailPath(campaignIdx), { replace: true });
  }

  return (
    <>
      <AlertDialog
        open={dialog === "requiredInfo"}
        onOpenChange={(isOpen) => !isOpen && closeDialog()}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("dialog.requiredInfo.title")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("dialog.requiredInfo.description")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={closeDialog}>
              {tCommon("action.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={dialog === "leaveConfirm"}
        onOpenChange={(isOpen) => !isOpen && leave.stay()}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("dialog.leaveConfirm.title")}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("dialog.leaveConfirm.description")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={leave.isSaving}>
              {tCommon("action.cancel")}
            </AlertDialogCancel>
            <AlertDialogAction
              variant="outline"
              disabled={leave.isSaving}
              onClick={(event) => {
                event.preventDefault();
                leave.leaveWithoutSaving();
              }}
            >
              {t("dialog.leaveConfirm.leave")}
            </AlertDialogAction>
            <Button
              isLoading={leave.isSaving}
              disabled={leave.isSaving}
              className="h-9.5 desktop:h-10"
              onClick={() => void leave.saveAndLeave()}
            >
              {tCommon("action.save")}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={dialog === "notEditable"}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("dialog.notEditable.title")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t(
                isDemo
                  ? "dialog.notEditable.demoDescription"
                  : "dialog.notEditable.description",
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={handleConfirmNotEditable}>
              {tCommon("action.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
