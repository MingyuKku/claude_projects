import { Download } from "lucide-react";
import { tryit } from "radash";
import { useState } from "react";
import { toast } from "sonner";

import {
  downloadManuscriptFile,
  useManuscriptFiles,
} from "@/entities/campaign-progress";
import { useTranslation } from "@/shared/i18n";
import { formatFileSize, saveFile } from "@/shared/lib";
import { Button } from "@/shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

import { formatRegisteredAt } from "../../lib/format-file";

import type { ManuscriptFile } from "@/entities/campaign-progress";

interface ManuscriptDownloadMenuProps {
  campaignIdx: number;
  manuscriptMapId: number;
}

// 원고 내려받기(REQ-14-0102): 아이콘을 누르면 원본·직권 수정본 두 줄(파일명·용량·등록 일시)이 뜨고, 줄을 눌러 받음.
// 시안은 아이콘만 있어 메뉴 모양은 사용자 결정(2026-12-01)으로 공용 드롭다운을 씀.
export function ManuscriptDownloadMenu({
  campaignIdx,
  manuscriptMapId,
}: ManuscriptDownloadMenuProps) {
  const { t } = useTranslation("features/review-manuscript");
  const [isOpen, setIsOpen] = useState(false);
  const { files, isError, reload } = useManuscriptFiles(
    campaignIdx,
    manuscriptMapId,
    isOpen,
  );

  async function download(file: ManuscriptFile) {
    const [error, result] = await tryit(downloadManuscriptFile)(
      campaignIdx,
      manuscriptMapId,
      file.version,
    );
    if (error) {
      toast.error(t("detail.download.failed"));
      return;
    }
    saveFile(
      result.blob,
      result.fileName ?? file.fileName ?? t("detail.download.fallbackName"),
    );
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost-foreground"
          size="icon-xs"
          aria-label={t("detail.card.download")}
        >
          <Download />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {isError ? (
          <DropdownMenuItem
            onSelect={(event) => {
              event.preventDefault();
              void reload();
            }}
          >
            {t("detail.download.retry")}
          </DropdownMenuItem>
        ) : files === undefined ? (
          <DropdownMenuItem disabled>
            {t("detail.download.loading")}
          </DropdownMenuItem>
        ) : (
          files.map((file) => {
            const meta = [
              file.fileSize === null ? null : formatFileSize(file.fileSize),
              formatRegisteredAt(file.registeredAt),
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              <DropdownMenuItem
                key={file.version}
                className="flex-col items-start gap-1"
                onSelect={() => void download(file)}
              >
                <span className="w-full truncate ds-text-sm-5-medium">
                  {file.fileName ??
                    t(
                      `detail.download.version.${file.version === "ORIGINAL" ? "original" : "edited"}`,
                    )}
                </span>
                {meta && (
                  <span className="ds-text-xs-4-normal text-muted-foreground">
                    {meta}
                  </span>
                )}
              </DropdownMenuItem>
            );
          })
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
