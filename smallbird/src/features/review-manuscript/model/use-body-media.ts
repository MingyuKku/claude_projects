import { tryit } from "radash";
import { useEffect, useRef } from "react";

import {
  applySyncedBodyMedia,
  bindBodyMedia,
  collectBodyMedia,
  createVideoThumbnail,
  withUniqueName,
} from "../lib/body-media";

import type { ManuscriptMedia } from "@/entities/campaign-progress";
import type { Editor } from "@/shared/lib/rich-text";

/**
 * 블로그 원고 본문의 사진·영상(본문 이미지 = 파일 목록). 새로 넣은 파일은 저장 전까지 화면에만 두고
 * (`pending`), 저장할 때 본문 순서대로 파일 목록을 만들어 보냄.
 */
export function useBodyMedia() {
  // 새로 넣은 이미지의 짝 표시 → 올릴 파일.
  const pending = useRef(new Map<string, File>());
  // 새 사진 미리보기 주소. 닫을 때 놓아 줌.
  const previews = useRef(new Set<string>());
  useEffect(() => {
    const created = previews.current;
    return () => created.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  return {
    bind: bindBodyMedia,
    /** 고른 파일을 커서 자리에 넣음. 사진·영상이 아닌 파일 수(`invalid`)와 썸네일을 못 만든 영상 수(`failed`)를 돌려줌. */
    async insert(editor: Editor, files: File[]) {
      let invalid = 0;
      let failed = 0;
      const nodes = [];
      for (const [index, picked] of files.entries()) {
        const isVideo = picked.type.startsWith("video/");
        if (!isVideo && !picked.type.startsWith("image/")) {
          invalid += 1;
          continue;
        }
        const file = withUniqueName(picked, index);
        let src: string;
        if (isVideo) {
          const [error, thumbnail] = await tryit(createVideoThumbnail)(file);
          if (error) {
            failed += 1;
            continue;
          }
          src = thumbnail;
        } else {
          src = URL.createObjectURL(file);
          previews.current.add(src);
        }
        const key = `n${String(Date.now())}-${String(index)}`;
        pending.current.set(key, file);
        nodes.push({
          type: "image",
          attrs: {
            src,
            alt: file.name,
            // 영상 썸네일은 title "video"로 구분(v2·인플루언서 앱과 같음).
            title: isVideo ? "video" : file.name,
            localKey: key,
          },
        });
      }
      if (nodes.length > 0) editor.chain().focus().insertContent(nodes).run();
      return { invalid, failed };
    },
    collect: (editor: Editor, media: ManuscriptMedia[]) =>
      collectBodyMedia(editor.state.doc, media, pending.current),
    applySynced: (editor: Editor, media: ManuscriptMedia[]) =>
      applySyncedBodyMedia(editor, media, pending.current),
  };
}
