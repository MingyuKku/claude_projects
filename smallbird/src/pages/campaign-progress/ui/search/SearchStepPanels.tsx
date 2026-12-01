import { CreatorFullScreen } from "@/entities/creator";
import {
  BasicFilterPanel,
  DetailFilterPanel,
  DetailFilterSheet,
} from "@/features/filter-creators";
import {
  ManageFoldersPanel,
  ManageFoldersSheet,
} from "@/features/manage-folders";
import { RecommendAssistantFullScreen } from "@/features/recommend-creators";

import type { MatchingCategory } from "@/entities/creator";
import type {
  BasicFilterValue,
  CostFilterValue,
  DetailFilterValue,
} from "@/features/filter-creators";

export type SearchStepPanel = "basic" | "detail" | "assistant" | "folders";

/** TAB·MO에서 목록을 덮는 전체 화면인지(기본 필터는 MO만). */
export function isPanelFullScreen(
  panel: SearchStepPanel | null,
  isTabletUp: boolean,
  isDesktop: boolean,
) {
  if (panel === "basic") return !isTabletUp;
  return panel !== null && !isDesktop;
}

interface SearchStepPanelsProps {
  openPanel: SearchStepPanel | null;
  isTabletUp: boolean;
  isDesktop: boolean;
  userName: string;
  categories: MatchingCategory[];
  allCategoryName: string | undefined;
  categoryIdxs: number[];
  cost: CostFilterValue;
  detailFilter: DetailFilterValue;
  onApplyBasicFilter: (next: BasicFilterValue) => void;
  onApplyDetailFilter: (next: DetailFilterValue) => void;
  onFoldersSaved: () => void;
  onFoldersSaveFailed: () => void;
  onClose: () => void;
}

/** 탐색 단계의 필터·AI 도우미·폴더 관리. PC는 오른쪽 시트, TAB·MO는 목록을 덮는 전체 화면. */
export function SearchStepPanels({
  openPanel,
  isTabletUp,
  isDesktop,
  userName,
  categories,
  allCategoryName,
  categoryIdxs,
  cost,
  detailFilter,
  onApplyBasicFilter,
  onApplyDetailFilter,
  onFoldersSaved,
  onFoldersSaveFailed,
  onClose,
}: SearchStepPanelsProps) {
  return (
    <>
      {openPanel === "detail" && !isDesktop && (
        <CreatorFullScreen>
          <DetailFilterPanel
            value={detailFilter}
            isTabletUp={isTabletUp}
            onApply={onApplyDetailFilter}
            onClose={onClose}
          />
        </CreatorFullScreen>
      )}
      {openPanel === "assistant" && !isDesktop && (
        <RecommendAssistantFullScreen userName={userName} onClose={onClose} />
      )}
      {openPanel === "basic" && !isTabletUp && (
        <CreatorFullScreen>
          <BasicFilterPanel
            categories={categories}
            allCategoryName={allCategoryName}
            value={{ platform: undefined, categoryIdxs, cost }}
            onApply={onApplyBasicFilter}
            onClose={onClose}
          />
        </CreatorFullScreen>
      )}
      {openPanel === "folders" && !isDesktop && (
        <CreatorFullScreen>
          <ManageFoldersPanel
            onClose={onClose}
            onSaved={onFoldersSaved}
            onSaveFailed={onFoldersSaveFailed}
          />
        </CreatorFullScreen>
      )}
      <ManageFoldersSheet
        isOpen={isDesktop && openPanel === "folders"}
        onClose={onClose}
        onSaved={onFoldersSaved}
        onSaveFailed={onFoldersSaveFailed}
      />
      <DetailFilterSheet
        className="w-90.5"
        isOpen={isDesktop && openPanel === "detail"}
        value={detailFilter}
        onApply={onApplyDetailFilter}
        onClose={onClose}
      />
    </>
  );
}
