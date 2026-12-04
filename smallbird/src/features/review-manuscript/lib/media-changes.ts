import type {
  ManuscriptMedia,
  ManuscriptMediaChange,
} from "@/entities/campaign-progress";

/** 편집기 목록의 한 칸. 기존 파일(서버 id·원래 자리)이거나 새로 고른 파일. */
export type EditableMedia =
  | { key: string; isVideo: boolean; url: string; existing: ManuscriptMedia }
  | { key: string; isVideo: boolean; url: string; file: File };

/** 서버 파일 하나의 짝 표시(사진 `i{id}`·영상 `v{id}`). */
export const mediaKey = (media: ManuscriptMedia) =>
  `${media.isVideo ? "v" : "i"}${String(media.id)}`;

export interface MediaChanges {
  images: ManuscriptMediaChange | null;
  videos: ManuscriptMediaChange | null;
}

/**
 * 목록(지금 순서)과 지운 기존 파일로 서버에 보낼 변경을 만듦(광고주 v2 `getFileListFromChild`와 같음).
 * 자리는 사진·영상을 합친 목록의 위치. 바뀐 것이 없는 종류는 null.
 */
export function buildMediaChanges(
  items: EditableMedia[],
  removed: ManuscriptMedia[],
): MediaChanges {
  const build = (isVideo: boolean): ManuscriptMediaChange | null => {
    const change: ManuscriptMediaChange = {
      files: [],
      filesIndex: [],
      delArr: removed.filter((m) => m.isVideo === isVideo).map((m) => m.id),
      orderIndex: [],
    };
    items.forEach((item, index) => {
      if (item.isVideo !== isVideo) return;
      if ("file" in item) {
        change.files.push(item.file);
        change.filesIndex.push(index);
      } else if (item.existing.index !== index) {
        change.orderIndex.push({
          prevIndex: item.existing.index,
          nextIndex: index,
        });
      }
    });
    const isEmpty =
      change.files.length === 0 &&
      change.delArr.length === 0 &&
      change.orderIndex.length === 0;
    return isEmpty ? null : change;
  };
  return { images: build(false), videos: build(true) };
}
