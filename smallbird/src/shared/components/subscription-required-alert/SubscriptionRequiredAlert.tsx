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

interface SubscriptionRequiredAlertProps {
  open: boolean;
  onCancel: () => void;
  onSubscribe: () => void;
}

// 서버가 PICK형 구독 없음·만료로 거절했을 때(403 SUBSCRIPTION_REQUIRED) 띄우는 안내 알럿. 문구는 모든 화면이 같아 common에서 가져옴.
export function SubscriptionRequiredAlert({
  open,
  onCancel,
  onSubscribe,
}: SubscriptionRequiredAlertProps) {
  const { t } = useTranslation();

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onCancel();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("subscriptionRequired.title")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("subscriptionRequired.description")}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("action.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            onClick={(event) => {
              // 기본 동작은 닫기(취소와 같은 처리)라 구독 화면 이동을 덮음.
              event.preventDefault();
              onSubscribe();
            }}
          >
            {t("subscriptionRequired.action")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
