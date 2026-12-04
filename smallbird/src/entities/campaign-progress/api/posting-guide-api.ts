import { isApiError, serverApiV3 } from "@/shared/api";

import {
  toBasicConditionRequest,
  transformPostingGuide,
  transformPostingGuidePayment,
  transformPostingGuidePreview,
} from "../lib/transform-posting-guide";
import {
  postingGuidePaymentSchema,
  postingGuidePreviewSchema,
  postingGuideSchema,
} from "../model/posting-guide-schema";

import type {
  PostingGuide,
  PostingGuideBasicCondition,
  PostingGuideMediaType,
  PostingGuideMethod,
  PostingGuidePayment,
  PostingGuidePreview,
} from "../model/posting-guide";

function guidePath(campaignIdx: number, rest = "") {
  return `/campaign/${campaignIdx}/posting-guide${rest}`;
}

function parseGuide(response: unknown) {
  return transformPostingGuide(postingGuideSchema.parse(response));
}

/** 가이드 상세. 아직 만든 적이 없으면 서버가 404를 주고, 화면은 null(작성 전)로 받음. */
export async function fetchPostingGuide(
  campaignIdx: number,
): Promise<PostingGuide | null> {
  try {
    return parseGuide(await serverApiV3.get(guidePath(campaignIdx)));
  } catch (error) {
    if (isApiError(error) && error.status === 404) return null;
    throw error;
  }
}

/** 작성 방식을 골라 가이드를 만듦. 캠페인당 한 번만 되고 이미 있으면 409(백엔드 요청 B-12). */
export async function startPostingGuide(
  campaignIdx: number,
  method: PostingGuideMethod,
) {
  return parseGuide(
    await serverApiV3.post(guidePath(campaignIdx), { creationMethod: method }),
  );
}

/** 기본 조건 저장. 따로 임시저장 API가 없고 이 저장이 곧 작성 중(DRAFT) 저장. */
export async function savePostingGuideBasicCondition(
  campaignIdx: number,
  condition: PostingGuideBasicCondition,
) {
  return parseGuide(
    await serverApiV3.put(
      guidePath(campaignIdx, "/basic-condition"),
      toBasicConditionRequest(condition),
    ),
  );
}

/** 예시 탭의 콘텐츠 개요 저장. 전체 교체라 빈 값이면 지워짐. */
export async function savePostingGuideContent(
  campaignIdx: number,
  contentGuide: string,
) {
  return parseGuide(
    await serverApiV3.put(guidePath(campaignIdx, "/examples"), {
      contentGuide: contentGuide.trim() || null,
    }),
  );
}

/**
 * 미리보기(캠페인 정보 + 지금까지 저장한 가이드).
 * `token`이 있으면 인플루언서 공개용 API로 로그인 없이 읽음(응답 모양은 같음, 무효·만료면 404).
 */
export async function fetchPostingGuidePreview(
  campaignIdx: number,
  token?: string,
): Promise<PostingGuidePreview> {
  const response = token
    ? await serverApiV3.get(guidePath(campaignIdx, "/public-preview"), {
        params: { token },
      })
    : await serverApiV3.get(guidePath(campaignIdx, "/preview"));
  return transformPostingGuidePreview(
    postingGuidePreviewSchema.parse(response),
  );
}

/** 건너뛰기. 가이드가 없어도 되고, 쓰던 내용은 지우지 않음. */
export async function skipPostingGuide(campaignIdx: number) {
  return parseGuide(await serverApiV3.post(guidePath(campaignIdx, "/skip")));
}

/** 확정. 확정 뒤에는 고칠 수 없음(REQ-14-0028). */
export async function confirmPostingGuide(campaignIdx: number) {
  return parseGuide(await serverApiV3.put(guidePath(campaignIdx, "/confirm")));
}

/** AI 가이드 결제 화면 값. `isPaid`면(등록 때 구독 포함) AI 방식을 쓸 수 있음. */
export async function fetchPostingGuidePayment(
  campaignIdx: number,
): Promise<PostingGuidePayment> {
  return transformPostingGuidePayment(
    postingGuidePaymentSchema.parse(
      await serverApiV3.get(guidePath(campaignIdx, "/payment")),
    ),
  );
}

// 예시 카드(직접 작성). 모두 바뀐 가이드 전체를 돌려줌. 파일은 `POST /v3/campaign/files`로 먼저 올린 번호를 넘김(B-21).
function examplePath(campaignIdx: number, exampleIdx: number, rest = "") {
  return guidePath(campaignIdx, `/examples/files/${exampleIdx}${rest}`);
}

/** 새 카드(첫 파일). 제목·코멘트는 비워 두고 카드에서 따로 저장. */
export async function createPostingGuideExample(
  campaignIdx: number,
  attachmentIdx: number,
  mediaType: PostingGuideMediaType,
) {
  return parseGuide(
    await serverApiV3.post(guidePath(campaignIdx, "/examples/files"), {
      attachmentIdx,
      mediaType,
    }),
  );
}

/** 이미지 카드에 파일 추가(B-17, 영상 카드는 1개 고정). */
export async function appendPostingGuideExampleFile(
  campaignIdx: number,
  exampleIdx: number,
  attachmentIdx: number,
) {
  return parseGuide(
    await serverApiV3.post(examplePath(campaignIdx, exampleIdx, "/files"), {
      attachmentIdx,
    }),
  );
}

/** 카드 제목·코멘트(B-14). */
export async function updatePostingGuideExample(
  campaignIdx: number,
  exampleIdx: number,
  text: { title: string; comment: string },
) {
  return parseGuide(
    await serverApiV3.put(examplePath(campaignIdx, exampleIdx), text),
  );
}

export async function deletePostingGuideExample(
  campaignIdx: number,
  exampleIdx: number,
) {
  return parseGuide(
    await serverApiV3.delete(examplePath(campaignIdx, exampleIdx)),
  );
}

/** 카드 안 파일 하나. 마지막 파일이면 서버가 카드도 지움. */
export async function deletePostingGuideExampleFile(
  campaignIdx: number,
  exampleIdx: number,
  fileIdx: number,
) {
  return parseGuide(
    await serverApiV3.delete(
      examplePath(campaignIdx, exampleIdx, `/files/${fileIdx}`),
    ),
  );
}

/** 카드 순서(B-18). 이 가이드의 카드 전체를 빠짐없이. */
export async function savePostingGuideExampleOrder(
  campaignIdx: number,
  exampleIdxList: number[],
) {
  return parseGuide(
    await serverApiV3.put(guidePath(campaignIdx, "/examples/order"), {
      exampleIdxList,
    }),
  );
}

/** 카드 안 이미지 순서(B-18). 그 카드의 파일 전체를 빠짐없이. */
export async function savePostingGuideExampleFileOrder(
  campaignIdx: number,
  exampleIdx: number,
  contentsIdxList: number[],
) {
  return parseGuide(
    await serverApiV3.put(examplePath(campaignIdx, exampleIdx, "/order"), {
      contentsIdxList,
    }),
  );
}

/** 영상 구간 추가·수정(B-5·B-14). 앞 구간의 끝 이상에서 시작하고 끝은 시작보다 커야 함(아니면 400). */
export async function savePostingGuideTimecode(
  campaignIdx: number,
  exampleIdx: number,
  range: { start: string; end: string },
  timecodeIdx?: number,
) {
  const body = { startTime: range.start, timecode: range.end };
  const path = examplePath(
    campaignIdx,
    exampleIdx,
    timecodeIdx === undefined ? "/timecode" : `/timecode/${timecodeIdx}`,
  );
  return parseGuide(
    timecodeIdx === undefined
      ? await serverApiV3.post(path, body)
      : await serverApiV3.put(path, body),
  );
}

export async function deletePostingGuideTimecode(
  campaignIdx: number,
  exampleIdx: number,
  timecodeIdx: number,
) {
  return parseGuide(
    await serverApiV3.delete(
      examplePath(campaignIdx, exampleIdx, `/timecode/${timecodeIdx}`),
    ),
  );
}
