import { useTranslation } from "@/shared/i18n";
import { Separator } from "@/shared/ui/separator";
import { TabsList, TabsTrigger } from "@/shared/ui/tabs";

import { BookmarkFolderChips } from "./BookmarkFolderChips";

interface SearchTabBarProps {
  isBookmarkTab: boolean;
  selectedFolderIdx: number | null;
  onSelectFolder: (folderIdx: number | null) => void;
  onClickSettings: () => void;
}

/** 전체·즐겨찾기 탭. 즐겨찾기면 PC·TAB은 같은 줄(구분선 뒤), MO는 다음 줄에 폴더 칩. */
export function SearchTabBar({
  isBookmarkTab,
  selectedFolderIdx,
  onSelectFolder,
  onClickSettings,
}: SearchTabBarProps) {
  const { t } = useTranslation("pages/campaign-progress");
  return (
    <div className="mb-(--ds-gap-3) flex flex-col gap-3 tablet:flex-row tablet:items-center tablet:gap-4 desktop:mb-0">
      <TabsList className="shrink-0">
        <TabsTrigger value="all">{t("search.tab.all")}</TabsTrigger>
        <TabsTrigger value="bookmark">{t("search.tab.bookmark")}</TabsTrigger>
      </TabsList>
      {isBookmarkTab && (
        <>
          <Separator
            orientation="vertical"
            className="hidden h-6! tablet:block"
          />
          <BookmarkFolderChips
            selectedFolderIdx={selectedFolderIdx}
            onSelectFolder={onSelectFolder}
            onClickSettings={onClickSettings}
          />
        </>
      )}
    </div>
  );
}
