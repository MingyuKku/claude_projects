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

export type GuideDialog = "skip" | "confirm" | "aiUnpaid";

interface GuideDialogsProps {
  dialog: GuideDialog | null;
  onClose: () => void;
  onSkip: () => void;
  onConfirm: () => void;
  onPay: () => void;
}

// 확정 알럿은 확정 뒤 안내가 아니라 확정 전에 묻는 창임.
export function GuideDialogs({
  dialog,
  onClose,
  onSkip,
  onConfirm,
  onPay,
}: GuideDialogsProps) {
  const { t } = useTranslation("features/write-posting-guide");
  const { t: tCommon } = useTranslation();
  const contents = {
    skip: {
      title: t("dialog.skip.title"),
      description: t("dialog.skip.description"),
      action: t("dialog.skip.action"),
      onAction: onSkip,
    },
    confirm: {
      title: t("dialog.confirm.title"),
      description: t("dialog.confirm.description"),
      action: tCommon("action.confirm"),
      onAction: onConfirm,
    },
    aiUnpaid: {
      title: t("dialog.aiUnpaid.title"),
      description: t("dialog.aiUnpaid.description"),
      action: tCommon("action.confirm"),
      onAction: onPay,
    },
  };
  const content = contents[dialog ?? "confirm"];

  return (
    <AlertDialog
      open={dialog !== null}
      onOpenChange={(isOpen) => !isOpen && onClose()}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{content.title}</AlertDialogTitle>
          <AlertDialogDescription>{content.description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{tCommon("action.cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={content.onAction}>
            {content.action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
