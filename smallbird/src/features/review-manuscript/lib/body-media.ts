import { mediaKey } from "./media-changes";

import type { EditableMedia } from "./media-changes";
import type { ManuscriptMedia } from "@/entities/campaign-progress";
import type { Editor } from "@/shared/lib/rich-text";

/** 본문 이미지에 짝·주소를 붙이는 갱신은 "고친 것"으로 치지 않음(이 표시가 붙은 트랜잭션). */
export const SILENT_META = "manuscriptBodyMedia";

type DocNode = Editor["state"]["doc"];

function images(doc: DocNode) {
  const found: { node: DocNode; pos: number }[] = [];
  doc.descendants((node, pos) => {
    if (node.type.name === "image") found.push({ node, pos });
  });
  return found;
}

function dispatchSilently(editor: Editor, tr: Editor["state"]["tr"]) {
  if (!tr.docChanged) return;
  editor.view.dispatch(
    tr.setMeta(SILENT_META, true).setMeta("addToHistory", false),
  );
}

/**
 * 본문 이미지(사진·영상 썸네일)마다 서버 파일을 짝지어 `localKey`를 붙임. 파일명(alt)이 같은 파일을 먼저,
 * 남은 것은 순서대로(인플루언서 앱이 본문 n번째 이미지를 n번째 파일과 짝짓는 규칙).
 */
export function bindBodyMedia(editor: Editor, media: ManuscriptMedia[]) {
  const found = images(editor.state.doc);
  const unused = [...media];
  const matched = found.map(({ node }) => {
    const index = unused.findIndex(
      (item) => item.fileName !== null && item.fileName === node.attrs.alt,
    );
    return index >= 0 ? unused.splice(index, 1)[0] : undefined;
  });
  const tr = editor.state.tr;
  found.forEach(({ node, pos }, index) => {
    const item = matched[index] ?? unused.shift();
    if (item)
      tr.setNodeMarkup(pos, undefined, {
        ...node.attrs,
        localKey: mediaKey(item),
      });
  });
  dispatchSilently(editor, tr);
}

/**
 * 본문 이미지 순서대로 파일 목록을 만듦(새로 넣은 파일·기존 파일). 본문에서 사라진 기존 파일은 지운 것으로 봄.
 * 짝이 없는 이미지(다른 곳에서 붙여 넣은 그림 등)는 파일이 없어 목록에 넣지 않음.
 */
export function collectBodyMedia(
  doc: DocNode,
  media: ManuscriptMedia[],
  pending: Map<string, File>,
) {
  const byKey = new Map(media.map((item) => [mediaKey(item), item]));
  const seen = new Set<string>();
  const items: EditableMedia[] = [];
  for (const { node } of images(doc)) {
    const key = node.attrs.localKey as string | null;
    if (!key || seen.has(key)) continue;
    const file = pending.get(key);
    const existing = byKey.get(key);
    if (file) {
      seen.add(key);
      items.push({
        key,
        isVideo: node.attrs.title === "video",
        url: String(node.attrs.src),
        file,
      });
    } else if (existing) {
      seen.add(key);
      items.push({
        key,
        isVideo: existing.isVideo,
        url: existing.url,
        existing,
      });
    }
  }
  return {
    items,
    removed: media.filter((item) => !seen.has(mediaKey(item))),
  };
}

/**
 * 올린 뒤 서버 목록으로 본문 이미지를 맞춤: 새로 넣은 이미지는 파일명이 같은 서버 파일의 주소·짝으로 바꿈.
 * 아직 서버 파일을 못 찾은 새 이미지 수를 돌려줌(0이 아니면 본문을 저장하면 안 됨 — 임시 주소가 남음).
 */
export function applySyncedBodyMedia(
  editor: Editor,
  media: ManuscriptMedia[],
  pending: Map<string, File>,
) {
  const byName = new Map(media.map((item) => [item.fileName, item]));
  const tr = editor.state.tr;
  let left = 0;
  for (const { node, pos } of images(editor.state.doc)) {
    const key = node.attrs.localKey as string | null;
    const file = key ? pending.get(key) : undefined;
    if (!key || !file) continue;
    const uploaded = byName.get(file.name);
    if (!uploaded) {
      left += 1;
      continue;
    }
    pending.delete(key);
    tr.setNodeMarkup(pos, undefined, {
      ...node.attrs,
      src: uploaded.url,
      localKey: mediaKey(uploaded),
    });
  }
  dispatchSilently(editor, tr);
  return left;
}

/** 서버가 파일명으로 짝을 찾으므로 겹치지 않는 이름으로 바꿈(같은 파일을 두 번 넣어도 구분). */
export function withUniqueName(file: File, index: number) {
  return new File(
    [file],
    `${String(Date.now())}_${String(index)}_${file.name}`,
    {
      type: file.type,
    },
  );
}

/** 영상 첫 장면 썸네일(본문에는 영상 대신 썸네일 이미지가 들어감, v2·인플루언서 앱과 같음). */
export function createVideoThumbnail(file: File) {
  return new Promise<string>((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    const finish = (result: string | null) => {
      URL.revokeObjectURL(url);
      if (result) resolve(result);
      else reject(new Error("video thumbnail"));
    };
    video.muted = true;
    video.preload = "auto";
    video.onloadeddata = () => {
      video.currentTime = Math.min(0.1, video.duration || 0);
    };
    video.onseeked = () => {
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext("2d");
      if (!context) return finish(null);
      context.drawImage(video, 0, 0);
      finish(canvas.toDataURL("image/jpeg", 0.8));
    };
    video.onerror = () => finish(null);
    video.src = url;
  });
}
