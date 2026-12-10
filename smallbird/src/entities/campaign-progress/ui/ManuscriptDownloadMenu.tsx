import { Download } from "lucide-react";
import { tryit } from "radash";
import { useState } from "react";
import { toast } from "sonner";

import { useTranslation } from "@/shared/i18n";
import { saveFile } from "@/shared/lib";
import { Button } from "@/shared/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@/shared/ui/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

import { downloadManuscriptFile } from "../api/manuscript-download-api";
import { useManuscriptFiles } from "../api/use-manuscript-files";

import type { ManuscriptFile } from "../model/manuscript-download";

interface ManuscriptDownloadMenuProps {
  campaignIdx: number;
  manuscriptMapId: number;
  /** MO: 메뉴 대신 아래에서 올라오는 드로어. */
  isDrawer: boolean;
  /** 이 버전(ORIGINAL·CLIENT_EDIT)의 PDF·Word만 보임. */
  version: string;
}

const DRAWER_ITEM_CLASS_NAME =
  "flex h-9 w-full cursor-pointer items-center truncate rounded-sm p-2 text-left ds-text-sm-none-normal outline-hidden hover:bg-accent focus-visible:bg-accent";

// 원고 내려받기(REQ-14-0102): 아이콘을 누르면 PDF·Word 줄이 뜨고, 줄을 눌러 받음. MO는 드로어.
// 카드마다 한 버전만: 크리에이터 제출 카드는 원본, 광고주 직권 수정 완료 카드는 수정본(사용자 2026-12-09).
export function ManuscriptDownloadMenu({
  campaignIdx,
  manuscriptMapId,
  isDrawer,
  version,
}: ManuscriptDownloadMenuProps) {
  const { t } = useTranslation("entities/campaign-progress");
  const [isOpen, setIsOpen] = useState(false);
  const {
    files: allFiles,
    isError,
    reload,
  } = useManuscriptFiles(campaignIdx, manuscriptMapId, isOpen);
  const files = allFiles?.filter((file) => file.version === version);

  const versionLabel = (file: ManuscriptFile) =>
    t(
      `download.version.${file.version === "ORIGINAL" ? "original" : "edited"}`,
    );
  const formatLabel = (file: ManuscriptFile) =>
    file.format === "WORD" ? "Word" : "PDF";
  // 서버가 파일명을 안 주면 "원본.pdf"처럼 버전 이름 + 형식 확장자.
  const fileName = (file: ManuscriptFile) =>
    file.fileName ??
    `${versionLabel(file)}.${file.format === "WORD" ? "docx" : "pdf"}`;

  async function download(file: ManuscriptFile) {
    const [error, result] = await tryit(downloadManuscriptFile)(
      campaignIdx,
      manuscriptMapId,
      file.version,
      file.format,
    );
    if (error) {
      toast.error(t("download.failed"));
      return;
    }
    saveFile(result.blob, result.fileName ?? fileName(file));
  }

  // 줄 목록(불러오는 중·실패·파일 줄). 메뉴와 드로어가 같은 줄을 각자의 항목 부품으로 그림.
  const rows: { key: string; label: string; onSelect?: () => void }[] = isError
    ? [
        {
          key: "retry",
          label: t("download.retry"),
          onSelect: () => void reload(),
        },
      ]
    : files === undefined
      ? [{ key: "loading", label: t("download.loading") }]
      : files.map((file) => ({
          key: `${file.version}-${file.format}`,
          // 카드마다 한 버전만 보여서 문구에 원본·수정본을 붙이지 않음(사용자 2026-12-09).
          label: t("download.item", { format: formatLabel(file) }),
          onSelect: () => void download(file),
        }));

  const trigger = (
    <Button
      variant="ghost-foreground"
      size="icon-xs"
      aria-label={t("card.download")}
    >
      <Download />
    </Button>
  );

  if (isDrawer) {
    return (
      <Drawer open={isOpen} onOpenChange={setIsOpen}>
        <DrawerTrigger asChild>{trigger}</DrawerTrigger>
        <DrawerContent>
          <DrawerTitle className="sr-only">{t("card.download")}</DrawerTitle>
          <div className="px-4 py-4">
            <div className="flex flex-col pt-0.5 pb-1.5">
              {rows.map((row) =>
                row.key === "retry" ? (
                  // 다시 시도는 드로어를 닫지 않음.
                  <button
                    key={row.key}
                    type="button"
                    className={DRAWER_ITEM_CLASS_NAME}
                    onClick={row.onSelect}
                  >
                    {row.label}
                  </button>
                ) : (
                  <DrawerClose key={row.key} asChild>
                    <button
                      type="button"
                      disabled={!row.onSelect}
                      className={DRAWER_ITEM_CLASS_NAME}
                      onClick={row.onSelect}
                    >
                      {row.label}
                    </button>
                  </DrawerClose>
                ),
              )}
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>{trigger}</DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-50">
        {rows.map((row) => (
          <DropdownMenuItem
            key={row.key}
            disabled={!row.onSelect}
            className="h-9 ds-text-sm-none-normal"
            onSelect={(event) => {
              // 다시 시도는 메뉴를 닫지 않음.
              if (row.key === "retry") event.preventDefault();
              row.onSelect?.();
            }}
          >
            <span className="truncate">{row.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
