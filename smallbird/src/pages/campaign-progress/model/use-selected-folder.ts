import { useState } from "react";

import { useBookmarkFolders } from "@/entities/creator";

/** 즐겨찾기 탭에서 고른 폴더. 폴더 관리에서 지워졌으면 `전체`(null)로 봄(매칭 관리와 같음). */
export function useSelectedFolder() {
  const [picked, setPicked] = useState<number | null>(null);
  const { folders } = useBookmarkFolders();
  const isGone =
    picked !== null &&
    folders.length > 0 &&
    !folders.some((folder) => folder.folderIdx === picked);
  return [isGone ? null : picked, setPicked] as const;
}
