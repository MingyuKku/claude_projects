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

interface ManuscriptEditorDialogsProps {
  /** 나가기 확인(시안 14597:281018 "원고 수정 취소"). */
  isLeaveOpen?: boolean;
  onCancelLeave?: () => void;
  onLeave?: () => void;
  /** 수정 요청 완료(시안 14597:280679 "수정사항 전달 완료"). 두 버튼 모두 편집기를 닫음. */
  isSentOpen?: boolean;
  onCloseSent?: () => void;
}

export function ManuscriptEditorDialogs({
  isLeaveOpen = false,
  onCancelLeave,
  onLeave,
  isSentOpen = false,
  onCloseSent,
}: ManuscriptEditorDialogsProps) {
  const { t } = useTranslation("features/review-manuscript");
  return (
    <>
      {onLeave && (
        <AlertDialog
          open={isLeaveOpen}
          onOpenChange={(open) => {
            if (!open) onCancelLeave?.();
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("editor.leave.title")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("editor.leave.description")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("editor.leave.cancel")}</AlertDialogCancel>
              <AlertDialogAction onClick={onLeave}>
                {t("editor.leave.confirm")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      {onCloseSent && (
        <AlertDialog
          open={isSentOpen}
          onOpenChange={(open) => {
            if (!open) onCloseSent();
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("editor.sent.title")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("editor.sent.description")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("editor.sent.cancel")}</AlertDialogCancel>
              <AlertDialogAction>{t("editor.sent.confirm")}</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}
