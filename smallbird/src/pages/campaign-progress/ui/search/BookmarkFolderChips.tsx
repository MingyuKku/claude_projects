import { Settings2 } from "lucide-react";

import { useBookmarkFolders } from "@/entities/creator";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { toggleVariants } from "@/shared/ui/toggle";
import { ToggleGroup, ToggleGroupItem } from "@/shared/ui/toggle-group";

const ALL_VALUE = "all";

interface BookmarkFolderChipsProps {
  /** null이면 `전체`. */
  selectedFolderIdx: number | null;
  onSelectFolder: (folderIdx: number | null) => void;
  onClickSettings: () => void;
  className?: string;
}

// 즐겨찾기 탭의 폴더 칩. 고른 칩을 다시 누르면 `전체`로 돌아감(시안 주석).
// 폴더를 못 읽어도 `전체`와 설정은 남겨 목록은 볼 수 있게 함.
export function BookmarkFolderChips({
  selectedFolderIdx,
  onSelectFolder,
  onClickSettings,
  className,
}: BookmarkFolderChipsProps) {
  const { t } = useTranslation("pages/campaign-progress");
  const { folders } = useBookmarkFolders();
  return (
    // 선택 링(바깥 4px)이 가로 스크롤 영역에 잘리지 않게 안쪽 여백을 둠.
    <div
      className={cn("-m-1 flex min-w-0 gap-2 overflow-x-auto p-1", className)}
    >
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        spacing={2}
        aria-label={t("search.folder.label")}
        value={
          selectedFolderIdx === null ? ALL_VALUE : String(selectedFolderIdx)
        }
        onValueChange={(value) =>
          onSelectFolder(value && value !== ALL_VALUE ? Number(value) : null)
        }
      >
        <ToggleGroupItem value={ALL_VALUE} className="px-2.5">
          {t("search.folder.all")}
        </ToggleGroupItem>
        {folders.map((folder) =>
          folder.folderIdx === null ? null : (
            <ToggleGroupItem
              key={folder.folderIdx}
              value={String(folder.folderIdx)}
              className="px-2.5"
            >
              {folder.name}
            </ToggleGroupItem>
          ),
        )}
      </ToggleGroup>
      <button
        type="button"
        className={cn(
          toggleVariants({ variant: "outline", size: "sm" }),
          "shrink-0",
        )}
        aria-label={t("search.folder.settings")}
        onClick={onClickSettings}
      >
        <Settings2 />
      </button>
    </div>
  );
}
