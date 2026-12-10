import { useNavigate } from "react-router";

import { ROUTES } from "@/shared/config";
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

import type { MouseEvent } from "react";

interface CreatorAccessAlertProps {
  open: boolean;
  /** 비회원이면 회원가입, 회원이면 구독 안내. 닫히는 동안 문구가 바뀌지 않게 열림과 따로 받음. */
  isGuest: boolean;
  onClose: () => void;
}

// 이용 등급이 허용하지 않는 기능을 눌렀을 때 띄우는 안내. 모양은 `LoginRequiredAlert`와 같음.
export function CreatorAccessAlert({
  open,
  isGuest,
  onClose,
}: CreatorAccessAlertProps) {
  const { t } = useTranslation("features/creator-access");
  const { t: tCommon } = useTranslation("common");
  const navigate = useNavigate();
  const scope = isGuest ? "guest" : "member";

  // 이동하면 화면이 바뀌므로 알럿이 닫히며 `onClose`가 도는 것을 막음(이동을 되돌리지 않게).
  function handleClickAction(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    void navigate(isGuest ? ROUTES.join : ROUTES.mypageSubscribe);
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t(`${scope}.title`)}</AlertDialogTitle>
          <AlertDialogDescription>
            {t(`${scope}.description`)}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{tCommon("action.cancel")}</AlertDialogCancel>
          <AlertDialogAction onClick={handleClickAction}>
            {t(`${scope}.action`)}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
