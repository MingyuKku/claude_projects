import { tryit } from "radash";
import { useEffect, useRef, useState } from "react";

import {
  fetchManuscriptMedia,
  saveManuscriptMedia,
} from "@/entities/campaign-progress";

import { buildMediaChanges, mediaKey } from "../lib/media-changes";

import type { EditableMedia } from "../lib/media-changes";
import type { ManuscriptMedia } from "@/entities/campaign-progress";

/**
 * 사진·영상을 서버 목록으로 다시 맞춰서 이번 저장을 멈춤(화면에서 고친 사진·영상이 서버 상태로 돌아감).
 * 저장·수정 요청을 실패로 끝내고 다시 확인하게 하려고 던짐.
 */
export class MediaResyncedError extends Error {
  constructor() {
    super("manuscript media resynced");
    this.name = "MediaResyncedError";
  }
}

const toItem = (media: ManuscriptMedia): EditableMedia => ({
  key: mediaKey(media),
  isVideo: media.isVideo,
  url: media.url,
  existing: media,
});

/** 원고 사진·영상 편집 상태. 저장 전까지 화면에서만 바꾸고, 저장할 때 `changes()`로 보냄(v2와 같음). */
export function useMediaDraft(initial: ManuscriptMedia[]) {
  const [items, setItems] = useState(() => initial.map(toItem));
  const [removed, setRemoved] = useState<ManuscriptMedia[]>([]);
  // 새 파일 미리보기 주소. 지우거나 다시 읽거나 닫을 때 놓아 줌.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const created = previews.current;
    return () => created.forEach((url) => URL.revokeObjectURL(url));
  }, []);
  const release = (url: string) => {
    if (!previews.current.delete(url)) return;
    URL.revokeObjectURL(url);
  };

  // 보낸 뒤 서버 목록을 다시 읽어 맞춰야 하는지(다시 읽기 실패 때 남음, 같은 파일을 두 번 보내지 않게).
  const needsResync = useRef(false);

  async function resync(
    campaignIdx: number,
    manuscriptMapId: number,
    onSynced: (media: ManuscriptMedia[]) => void,
  ) {
    const media = await fetchManuscriptMedia(campaignIdx, manuscriptMapId);
    needsResync.current = false;
    reset(media);
    onSynced(media);
  }

  function reset(media: ManuscriptMedia[]) {
    previews.current.forEach((url) => URL.revokeObjectURL(url));
    previews.current.clear();
    setItems(media.map(toItem));
    setRemoved([]);
  }

  return {
    items,
    /** 지금 서버에 있는 파일(마지막으로 읽은 목록). */
    serverMedia: items.flatMap((item) =>
      "existing" in item ? [item.existing] : [],
    ),
    add(files: File[]) {
      const added = files.map((file, offset) => {
        const url = URL.createObjectURL(file);
        previews.current.add(url);
        return {
          key: `n${String(Date.now())}-${String(offset)}`,
          isVideo: file.type.startsWith("video/"),
          url,
          file,
        };
      });
      setItems((current) => [...current, ...added]);
    },
    remove(key: string) {
      const item = items.find((candidate) => candidate.key === key);
      if (!item) return;
      if ("existing" in item)
        setRemoved((current) => [...current, item.existing]);
      else release(item.url);
      setItems((current) => current.filter((candidate) => candidate !== item));
    },
    /** 한 칸 앞(-1)·뒤(1)로 옮김. */
    move(key: string, delta: -1 | 1) {
      setItems((current) => {
        const from = current.findIndex((item) => item.key === key);
        const to = from + delta;
        if (from < 0 || to < 0 || to >= current.length) return current;
        const next = [...current];
        [next[from], next[to]] = [
          next[to] as EditableMedia,
          next[from] as EditableMedia,
        ];
        return next;
      });
    },
    /**
     * 바뀐 사진·영상을 종류별로 저장함. 하나라도 저장되면(다른 하나가 실패해도) 서버 목록을 다시 읽어
     * 그 목록으로 다시 시작하고 알림. 그래야 다시 저장할 때 이미 올라간 파일을 또 보내지 않음.
     */
    async save(
      campaignIdx: number,
      manuscriptMapId: number,
      onSynced: (media: ManuscriptMedia[]) => void,
      /** 블로그처럼 본문 이미지 순서가 곧 파일 목록이면 그 목록(없으면 이 훅이 들고 있는 목록). */
      current?: { items: EditableMedia[]; removed: ManuscriptMedia[] },
    ) {
      // 지난번에 보낸 뒤 목록을 못 읽었으면, 화면 상태가 서버와 다를 수 있어 보내지 않고 먼저 맞춘 뒤 멈춤.
      if (needsResync.current) {
        await resync(campaignIdx, manuscriptMapId, onSynced);
        throw new MediaResyncedError();
      }
      const { images, videos } = buildMediaChanges(
        current?.items ?? items,
        current?.removed ?? removed,
      );
      let isSaved = false;
      try {
        if (images) {
          await saveManuscriptMedia(
            campaignIdx,
            manuscriptMapId,
            "images",
            images,
          );
          isSaved = true;
        }
        if (videos) {
          await saveManuscriptMedia(
            campaignIdx,
            manuscriptMapId,
            "videos",
            videos,
          );
          isSaved = true;
        }
      } catch (error) {
        if (isSaved) {
          needsResync.current = true;
          // 원래 저장 오류(409 등)를 그대로 올림. 다시 읽기가 실패해도 다음 저장 때 다시 맞춤.
          await tryit(resync)(campaignIdx, manuscriptMapId, onSynced);
        }
        throw error;
      }
      if (isSaved) {
        needsResync.current = true;
        await resync(campaignIdx, manuscriptMapId, onSynced);
      }
    },
  };
}
