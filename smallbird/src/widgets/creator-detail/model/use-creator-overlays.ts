import { useState } from "react";

import { isSameTargets, useRefreshCreatorDetail } from "@/entities/creator";

import type { CreatorViewModel } from "@/entities/creator";
import type { CreatorAccess } from "@/features/creator-access";

interface UseCreatorOverlaysOptions {
  /** 이용 등급. 허용하지 않는 기능을 누르면 창 대신 안내 알럿을 엶. */
  access: CreatorAccess;
  /** 목록에서 보고 있는 폴더. null이면 `전체`. */
  folderIdx: number | null;
  /** 저장·해제한 뒤 보고 있는 목록을 다시 읽음. */
  onReloadList: () => void;
  /** 해제한 크리에이터를 선택에서 뺌. */
  onDeselect: (keys: string[]) => void;
  /** 캠페인 제안을 켬(기본 켬). 캠페인 진행은 종료 캠페인이면 끔. */
  isProposalEnabled?: boolean;
}

/** 상세·즐겨찾기 저장·해제·캠페인 제안 창의 여닫힘. 화면은 `CreatorOverlays`가 그림. */
export function useCreatorOverlays({
  access,
  folderIdx,
  onReloadList,
  onDeselect,
  isProposalEnabled = true,
}: UseCreatorOverlaysOptions) {
  const refreshDetail = useRefreshCreatorDetail();
  const [detailCreator, setDetailCreator] = useState<CreatorViewModel | null>(
    null,
  );
  const [saveTargets, setSaveTargets] = useState<CreatorViewModel[] | null>(
    null,
  );
  const [removeTargets, setRemoveTargets] = useState<CreatorViewModel[] | null>(
    null,
  );
  // 닫히는 동안 알럿 문구가 바뀌지 않게 대상과 따로 둠.
  const [removeFolderIdx, setRemoveFolderIdx] = useState(folderIdx);

  const [proposeTargets, setProposeTargets] = useState<
    CreatorViewModel[] | null
  >(null);
  const [isAccessAlertOpen, setIsAccessAlertOpen] = useState(false);

  // 허용하지 않는 등급은 동작 대신 안내 알럿을 엶.
  function allow<T>(isAllowed: boolean, action: (value: T) => void) {
    return (value: T) => {
      if (isAllowed) action(value);
      else setIsAccessAlertOpen(true);
    };
  }

  // 제안 창은 열 때의 크리에이터를 들고 있어, 창 위에서 바꾼 저장 표시를 맞춰 줌.
  function syncBookmark(changed: CreatorViewModel[], isBookmarked: boolean) {
    const keys = new Set(changed.map((item) => item.key));
    setProposeTargets(
      (current) =>
        current?.map((item) =>
          keys.has(item.key) ? { ...item, isBookmarked } : item,
        ) ?? null,
    );
  }

  function openRemove(
    targets: CreatorViewModel[],
    targetFolderIdx: number | null,
  ) {
    setRemoveTargets(targets);
    setRemoveFolderIdx(targetFolderIdx);
  }

  function refresh() {
    onReloadList();
    void refreshDetail();
  }

  return {
    detailCreator,
    saveTargets,
    /** 해제할 폴더. null이면 모든 폴더에서 해제함. */
    removeFolderIdx,
    removeTargets,
    proposeTargets,
    /** TAB·MO에서 목록을 덮는 창이 열려 있음. */
    hasPanel:
      detailCreator !== null || saveTargets !== null || proposeTargets !== null,
    isAccessAlertOpen,
    isGuestAccess: access.level === "guest",
    openAccessAlert: () => setIsAccessAlertOpen(true),
    closeAccessAlert: () => setIsAccessAlertOpen(false),
    openDetail: allow(access.canViewDetail, setDetailCreator),
    openSave: allow(access.canBookmark, setSaveTargets),
    /** 목록의 해제는 보고 있는 폴더에서만 뺌. */
    openRemove: allow(access.canBookmark, (targets: CreatorViewModel[]) =>
      openRemove(targets, folderIdx),
    ),
    /** 꺼 둔 환경에서는 없음(버튼 비활성). */
    openPropose: isProposalEnabled
      ? allow(access.canPropose, setProposeTargets)
      : undefined,
    /** 상세·제안 창은 폴더와 상관없는 화면이라 모든 폴더에서 뺌. */
    toggleBookmark: allow(access.canBookmark, (creator: CreatorViewModel) => {
      if (creator.isBookmarked) openRemove([creator], null);
      else setSaveTargets([creator]);
    }),
    closeDetail: () => setDetailCreator(null),
    closeSave: () => setSaveTargets(null),
    closeRemove: () => setRemoveTargets(null),
    closePropose: () => setProposeTargets(null),
    handleProposed: () => {
      onDeselect((proposeTargets ?? []).map((item) => item.key));
      setProposeTargets((current) =>
        isSameTargets(current, proposeTargets) ? null : current,
      );
    },
    handleSaveFailed: refresh,
    handleSaved: () => {
      if (saveTargets) syncBookmark(saveTargets, true);
      setSaveTargets((current) =>
        isSameTargets(current, saveTargets) ? null : current,
      );
      refresh();
    },
    handleRemoved: () => {
      if (removeTargets) {
        onDeselect(removeTargets.map((item) => item.key));
        // 한 폴더에서만 해제하면 다른 폴더에는 남아 있을 수 있음.
        if (removeFolderIdx === null) syncBookmark(removeTargets, false);
      }
      setRemoveTargets(null);
      refresh();
    },
  };
}

export type CreatorOverlaysState = ReturnType<typeof useCreatorOverlays>;
