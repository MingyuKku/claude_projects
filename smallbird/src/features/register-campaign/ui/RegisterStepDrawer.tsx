import { XIcon } from "lucide-react";
import { useState } from "react";

import { AlignJustifyIcon } from "@/shared/components/icons";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle } from "@/shared/ui/sheet";

import type { ReactNode } from "react";

interface RegisterStepDrawerProps {
  /** 단계 목록. 단계를 고르면 `close`로 드로어를 닫음. */
  children: (close: () => void) => ReactNode;
}

// MO 헤더의 햄버거 버튼과 단계 드로어. 드로어는 왼쪽 222px(Figma `Sidebar / Sub / Mobile`).
export function RegisterStepDrawer({ children }: RegisterStepDrawerProps) {
  const { t } = useTranslation("features/register-campaign");
  const { t: tCommon } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        variant="outline-foreground"
        size="icon-sm"
        aria-label={t("nav.open")}
        onClick={() => setIsOpen(true)}
      >
        <AlignJustifyIcon className="size-4" />
      </Button>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-55.5 max-w-none border-r-0 tablet:max-w-none"
        >
          <SheetTitle className="sr-only">{t("nav.label")}</SheetTitle>
          <div className="flex h-full flex-col bg-muted/40">
            <div className="flex h-11 shrink-0 items-center justify-end pt-1 pr-0.5">
              <SheetClose asChild>
                <Button
                  variant="ghost-muted"
                  size="icon"
                  aria-label={tCommon("action.close")}
                >
                  <XIcon className="size-4 text-foreground" />
                </Button>
              </SheetClose>
            </div>
            <ScrollPanel className="flex-1" contentClassName="px-4 pt-1 pb-4">
              {children(() => setIsOpen(false))}
            </ScrollPanel>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
