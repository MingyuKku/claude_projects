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

/** 포스팅 완료 승인 확인(되돌릴 수 없음, 0114). */
export function ApproveDialog({
  isOpen,
  isBusy,
  onConfirm,
  onClose,
}: {
  isOpen: boolean;
  isBusy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useTranslation("features/confirm-posting");
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("approve.title")}</AlertDialogTitle>
          <AlertDialogDescription className="whitespace-pre-line">
            {t("approve.description")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isBusy}>
            {t("approve.cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={isBusy}
            onClick={(event) => {
              // 요청이 끝날 때까지 창을 닫지 않음.
              event.preventDefault();
              onConfirm();
            }}
          >
            {t("approve.confirm")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
