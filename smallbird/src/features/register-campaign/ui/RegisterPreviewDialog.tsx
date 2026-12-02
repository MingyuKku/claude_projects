import { X } from "lucide-react";
import { useState } from "react";

import { SubHeader } from "@/shared/components/app-header";
import { SkeletonGroup } from "@/shared/components/skeleton-presets";
import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Skeleton } from "@/shared/ui/skeleton";

import { useLastDefined } from "../model/use-last-defined";

interface RegisterPreviewDialogProps {
  /** 열 인플루언서 사이트 주소. null 이면 닫힘. */
  url: string | null;
  onClose: () => void;
}

// 인플루언서가 휴대폰으로 보는 모습을 확인하는 모바일 폭(390px) 팝업. 안의 화면은 인플루언서 사이트(v2)가 그림.
export function RegisterPreviewDialog({
  url,
  onClose,
}: RegisterPreviewDialogProps) {
  const { t } = useTranslation("features/register-campaign");
  const { t: tCommon } = useTranslation();
  // 닫는 즉시 주소가 null 이 되므로, 페이드아웃이 끝날 때까지 마지막 주소를 유지함.
  const shownUrl = useLastDefined(url);

  return (
    <Dialog open={url !== null} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex h-211 max-h-[calc(100dvh-2rem)] w-97.5 max-w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-97.5"
      >
        <SubHeader
          title={
            <DialogTitle className="ds-text-base-none-semibold">
              {t("action.preview")}
            </DialogTitle>
          }
          actions={
            <DialogClose asChild>
              <Button
                variant="ghost-foreground"
                size="icon"
                aria-label={tCommon("action.close")}
              >
                <X />
              </Button>
            </DialogClose>
          }
        />
        {/* 설명은 본문(인플루언서 화면) 자체라 별도 문구 없이 접근성 연결만 비워 둠. */}
        <DialogDescription className="sr-only" />
        {shownUrl && (
          <PreviewFrame url={shownUrl} title={t("action.preview")} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function PreviewFrame({ url, title }: { url: string; title: string }) {
  const [isLoaded, setIsLoaded] = useState(false);

  return (
    <div className="relative min-h-0 flex-1">
      {/* 복사 버튼(키워드·주소)이 navigator.clipboard 를 쓰므로 다른 출처 iframe 에 허용해야 함. */}
      <iframe
        title={title}
        src={url}
        allow="clipboard-write"
        onLoad={() => setIsLoaded(true)}
        className="size-full border-0"
      />
      {!isLoaded && (
        <SkeletonGroup className="absolute inset-0 flex flex-col gap-3 bg-background p-4">
          <Skeleton className="h-100 w-full rounded-xl" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
        </SkeletonGroup>
      )}
    </div>
  );
}
