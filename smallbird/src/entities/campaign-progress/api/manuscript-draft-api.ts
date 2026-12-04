import { isApiError, serverApiV3 } from "@/shared/api";

import { manuscriptBodyFromDownload } from "../lib/transform-manuscript-download";
import { transformManuscriptDraft } from "../lib/transform-manuscript-draft";
import {
  manuscriptImagesSchema,
  manuscriptTextSchema,
  manuscriptVideosSchema,
} from "../model/manuscript-draft-schema";
import { downloadManuscriptFile } from "./manuscript-download-api";

import type {
  ManuscriptDraft,
  ManuscriptDraftInput,
  ManuscriptMedia,
  ManuscriptMediaChange,
} from "../model/manuscript-draft";

const mapPath = (campaignIdx: number, manuscriptMapId: number, path: string) =>
  `/campaign/${campaignIdx}/posting/${manuscriptMapId}${path}`;

/**
 * 원고 사진·영상 목록(순서대로). 영상은 썸네일만 옴. 종류마다 "목록 없음"(404)은 빈 목록으로 보고,
 * 그 밖의 오류는 던짐(빈 목록으로 열면 기존 파일이 안 보이고 새 파일 순서가 겹침).
 */
export async function fetchManuscriptMedia(
  campaignIdx: number,
  manuscriptMapId: number,
): Promise<ManuscriptMedia[]> {
  const list = (path: string) =>
    serverApiV3
      .get(mapPath(campaignIdx, manuscriptMapId, path))
      .catch((error: unknown) => {
        if (isApiError(error) && error.status === 404) return [];
        throw error;
      });
  const [images, videos] = await Promise.all([
    list("/images"),
    list("/videos"),
  ]);
  return [
    ...manuscriptImagesSchema.parse(images).map((file) => ({
      id: file.id,
      index: file.imageIndex ?? 0,
      url: file.imageUrl ?? "",
      fileName: file.fileName ?? null,
      isVideo: false,
      duration: null,
    })),
    ...manuscriptVideosSchema.parse(videos).map((file) => ({
      id: file.id,
      index: file.videoIndex ?? 0,
      url: file.thumbnailUrl ?? "",
      fileName: file.fileName ?? null,
      isVideo: true,
      duration: file.duration ?? null,
    })),
  ].sort((a, b) => a.index - b.index);
}

/**
 * 편집기에 열 제목·본문·사진·영상. 본문 이미지 주소는 목록 파일명으로 맞춤.
 */
export async function fetchManuscriptDraft(
  campaignIdx: number,
  manuscriptMapId: number,
): Promise<ManuscriptDraft> {
  const [text, media] = await Promise.all([
    serverApiV3.get(mapPath(campaignIdx, manuscriptMapId, "/text")),
    fetchManuscriptMedia(campaignIdx, manuscriptMapId),
  ]);
  return {
    ...transformManuscriptDraft(manuscriptTextSchema.parse(text), media),
    media,
  };
}

/** 사진 또는 영상의 추가·삭제·순서 변경을 한 번에 저장(multipart). 응답에 주소는 없어 목록을 다시 읽음. */
export async function saveManuscriptMedia(
  campaignIdx: number,
  manuscriptMapId: number,
  kind: "images" | "videos",
  change: ManuscriptMediaChange,
) {
  const form = new FormData();
  for (const file of change.files) form.append("files", file);
  const json = (value: unknown) =>
    new Blob([JSON.stringify(value)], { type: "application/json" });
  form.append("filesIndex", json(change.filesIndex));
  form.append("delArr", json(change.delArr));
  form.append("orderIndex", json(change.orderIndex));
  await serverApiV3.post(
    mapPath(campaignIdx, manuscriptMapId, `/${kind}`),
    form,
  );
}

/**
 * 크리에이터가 마지막으로 제출한 원고 본문(변경 이력 비교 기준, REQ-14-0110). 이 회차의 원본(ORIGINAL) 다운로드
 * 파일에서 읽음(원본 회차 번호로 `/text`를 읽으면 404, stage 2026-12-03 확인).
 */
export async function fetchManuscriptOriginalContent(
  campaignIdx: number,
  manuscriptMapId: number,
) {
  const { blob } = await downloadManuscriptFile(
    campaignIdx,
    manuscriptMapId,
    "ORIGINAL",
  );
  return manuscriptBodyFromDownload(await blob.text());
}

/** 직권 수정 시작(상태가 수정 중이 됨). 처음 저장할 때 한 번 부름. */
export async function startManuscriptEditing(
  campaignIdx: number,
  manuscriptMapId: number,
) {
  await serverApiV3.put(mapPath(campaignIdx, manuscriptMapId, "/editing"));
}

/** 임시 저장(제목·본문 전체 교체). */
export async function saveManuscriptDraft(
  campaignIdx: number,
  manuscriptMapId: number,
  draft: ManuscriptDraftInput,
) {
  await serverApiV3.post(mapPath(campaignIdx, manuscriptMapId, "/text"), draft);
}

/** 수정 요청(= 직권 수정 완료). 크리에이터에게 다음 회차가 생기고 되돌릴 수 없음. */
export async function requestManuscriptRevision(
  campaignIdx: number,
  manuscriptMapId: number,
) {
  await serverApiV3.post(
    mapPath(campaignIdx, manuscriptMapId, "/chat/editing"),
  );
}
