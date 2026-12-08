import { ChevronLeft, NotepadText } from "lucide-react";
import { useState } from "react";

import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { ManuscriptEditorDialogs } from "./ManuscriptEditorDialogs";

import type { ReactNode } from "react";

/** 머리줄이 쓰는 편집기 값. */
export interface ManuscriptEditorFrameBase {
  layout: "desktop" | "tablet" | "mobile";
  onClickMemo: () => void;
  onClose: () => void;
}

interface EditorFrameProps extends ManuscriptEditorFrameBase {
  isDirty: boolean;
  isSaving?: boolean;
  isBusy?: boolean;
  onSave?: () => void;
  children: ReactNode;
}

/** 머리줄(뒤로·제목·메모·임시 저장, MO는 아래 줄 반반)과 나갈 때 묻는 창. */
export function EditorFrame({
  layout,
  isDirty,
  isSaving,
  isBusy,
  onSave,
  onClickMemo,
  onClose,
  children,
}: EditorFrameProps) {
  const { t } = useTranslation("features/review-manuscript");
  const { t: tCommon } = useTranslation();
  const [isLeaveOpen, setIsLeaveOpen] = useState(false);
  const isMobile = layout === "mobile";
  const isTablet = layout === "tablet";
  const back = () => (isDirty ? setIsLeaveOpen(true) : onClose());
  const memoButton = (
    <Button
      variant="outline-foreground"
      size="sm"
      className={cn(isMobile && "flex-1")}
      onClick={onClickMemo}
    >
      <NotepadText />
      {t("editor.memo")}
    </Button>
  );
  const saveButton = (
    <Button
      variant="outline-foreground"
      size="sm"
      className={cn(isMobile && "flex-1")}
      isLoading={isSaving}
      disabled={!onSave || isBusy}
      onClick={onSave}
    >
      {t("editor.save")}
    </Button>
  );

  return (
    <section
      aria-label={t("editor.heading")}
      className={cn(
        "flex min-h-0 flex-1 flex-col bg-background",
        isTablet && "overflow-hidden rounded-lg border",
      )}
    >
      <header
        className={cn(
          "flex shrink-0 border-b bg-background",
          isMobile
            ? "flex-col gap-2 px-4 pt-2 pb-3"
            : ["h-15 items-center px-5 py-3", isTablet ? "gap-2" : "gap-3"],
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Button
            variant="outline-foreground"
            size="icon-sm"
            aria-label={tCommon("action.back")}
            onClick={back}
          >
            <ChevronLeft />
          </Button>
          <h2
            className={cn(
              "min-w-0 flex-1 truncate",
              isTablet
                ? "ds-text-base-none-semibold"
                : "ds-text-base-7-semibold",
            )}
          >
            {t("editor.heading")}
          </h2>
        </div>
        <div className="flex gap-2 desktop:gap-3">
          {memoButton}
          {saveButton}
        </div>
      </header>
      {children}
      <ManuscriptEditorDialogs
        isLeaveOpen={isLeaveOpen}
        onCancelLeave={() => setIsLeaveOpen(false)}
        onLeave={() => {
          setIsLeaveOpen(false);
          onClose();
        }}
      />
    </section>
  );
}
