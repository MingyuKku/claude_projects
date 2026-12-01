import { serverApiV3 } from "@/shared/api";

import {
  transformManuscriptConversation,
  transformPostits,
} from "../lib/transform-manuscript-detail";
import {
  manuscriptChatAnchorSchema,
  manuscriptChatSchema,
  postitListSchema,
} from "../model/manuscript-detail-schema";

const postingPath = (campaignIdx: number, path = "") =>
  `/campaign/${campaignIdx}/posting${path}`;
const mapPath = (campaignIdx: number, manuscriptMapId: number, path: string) =>
  postingPath(campaignIdx, `/${manuscriptMapId}${path}`);

/** 대화 전체와 가장 최근 원고 제출 위치. 스레드는 크리에이터가 원고를 한 번 제출해야 생김. */
export async function fetchManuscriptConversation(
  campaignIdx: number,
  manuscriptMapId: number,
) {
  const [chat, anchor] = await Promise.all([
    serverApiV3.get(mapPath(campaignIdx, manuscriptMapId, "/chat")),
    serverApiV3.get(mapPath(campaignIdx, manuscriptMapId, "/chat-anchor")),
  ]);
  return transformManuscriptConversation(
    manuscriptChatSchema.parse(chat),
    manuscriptChatAnchorSchema.parse(anchor),
  );
}

/** 글 전송(최대 3,000자). 미신청 캠페인·없는 스레드는 409. */
export async function sendManuscriptMessage(
  campaignIdx: number,
  manuscriptMapId: number,
  body: string,
) {
  await serverApiV3.post(
    mapPath(campaignIdx, manuscriptMapId, "/chat/messages"),
    {
      body,
      attachmentIdx: null,
    },
  );
}

/** 파일 첨부 전송(이미지·문서만, 한 번에 하나). */
export async function sendManuscriptAttachment(
  campaignIdx: number,
  manuscriptMapId: number,
  file: File,
) {
  const form = new FormData();
  form.append("file", file);
  await serverApiV3.post(
    mapPath(campaignIdx, manuscriptMapId, "/chat/attachments"),
    form,
  );
}

/** 원고 승인. 되돌릴 수 없음(0107). */
export async function approveManuscript(
  campaignIdx: number,
  manuscriptMapId: number,
) {
  await serverApiV3.post(
    mapPath(campaignIdx, manuscriptMapId, "/chat/approval"),
  );
}

export async function fetchPostits(campaignIdx: number) {
  return transformPostits(
    postitListSchema.parse(
      await serverApiV3.get(postingPath(campaignIdx, "/memo")),
    ),
  );
}

export async function createPostit(
  campaignIdx: number,
  postit: { title: string; memo: string },
) {
  await serverApiV3.post(postingPath(campaignIdx, "/memo"), postit);
}

export async function updatePostit(
  campaignIdx: number,
  memoId: number,
  postit: { title: string; memo: string },
) {
  await serverApiV3.patch(postingPath(campaignIdx, `/memo/${memoId}`), postit);
}

export async function deletePostit(campaignIdx: number, memoId: number) {
  await serverApiV3.delete(postingPath(campaignIdx, `/memo/${memoId}`));
}
