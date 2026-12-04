import { serverApiV3 } from "@/shared/api";

import { transformManuscriptFiles } from "../lib/transform-manuscript-download";
import { manuscriptDownloadInfoSchema } from "../model/manuscript-download-schema";

import type { ManuscriptFile } from "../model/manuscript-download";

function downloadPath(campaignIdx: number, manuscriptMapId: number, rest = "") {
  return `/campaign/${campaignIdx}/posting/${manuscriptMapId}/download${rest}`;
}

/** 이 회차의 원본·직권 수정본 파일 정보. */
export async function fetchManuscriptFiles(
  campaignIdx: number,
  manuscriptMapId: number,
): Promise<ManuscriptFile[]> {
  return transformManuscriptFiles(
    manuscriptDownloadInfoSchema.parse(
      await serverApiV3.get(
        downloadPath(campaignIdx, manuscriptMapId, "-info"),
      ),
    ),
  );
}

/**
 * 원고 파일. `format`(PDF·WORD)을 안 주면 HTML. 브라우저에서는 파일 이름 헤더를 읽을 수 없어(CORS) 이름은
 * 파일 정보 값을 씀.
 */
export async function downloadManuscriptFile(
  campaignIdx: number,
  manuscriptMapId: number,
  version: string,
  format?: string,
) {
  return serverApiV3.download(downloadPath(campaignIdx, manuscriptMapId), {
    params: { version, format },
  });
}
