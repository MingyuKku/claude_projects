import { SubHeader } from "@/shared/components/app-header";
import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

import { RegisterStepDrawer } from "./RegisterStepDrawer";
import { RegisterStepNav } from "./RegisterStepNav";

import type { PendingSaveAction } from "../model/store";
import type { RegisterPreviewButtonState } from "./RegisterBottomBar";

interface RegisterMobileHeaderProps {
  title: string;
  /** 5단계 "미리보기". 없으면 그리지 않음. */
  preview: RegisterPreviewButtonState | null;
  /** 없으면 "임시저장"을 그리지 않음(반려 뒤 수정 모드). */
  onClickSave?: () => void;
  /** 저장을 기다리는 동작. "임시저장"이면 Loading, 그 밖의 저장 중에는 막음. */
  pendingSave: PendingSaveAction | null;
}

export function RegisterMobileHeader({
  title,
  preview,
  onClickSave,
  pendingSave,
}: RegisterMobileHeaderProps) {
  const { t } = useTranslation("features/register-campaign");

  return (
    <>
      <SubHeader
        variant="list"
        className="tablet:hidden"
        title={
          <span className="flex min-w-0 items-center gap-3">
            <RegisterStepDrawer>
              {(close) => <RegisterStepNav size="sm" onSelected={close} />}
            </RegisterStepDrawer>
            <h2 className="truncate">{title}</h2>
          </span>
        }
        actions={
          <span className="flex gap-2">
            {onClickSave && (
              <Button
                variant="outline-foreground"
                size="sm"
                isLoading={pendingSave === "saveDraft"}
                disabled={pendingSave !== null}
                onClick={onClickSave}
              >
                {t("action.saveDraftShort")}
              </Button>
            )}
            {preview && (
              <Button
                variant="outline-foreground"
                size="sm"
                isLoading={pendingSave === "preview"}
                disabled={!preview.isEnabled || pendingSave !== null}
                onClick={preview.onClick}
              >
                {t("action.preview")}
              </Button>
            )}
          </span>
        }
      />
    </>
  );
}
