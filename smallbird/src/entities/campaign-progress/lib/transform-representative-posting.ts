import type { RepresentativePosting } from "../model/representative-posting";
import type { representativePostingListSchema } from "../model/representative-posting-schema";
import type { z } from "zod";

const WEB_URL = /^https?:\/\//i;

export function transformRepresentativePostings(
  response: z.infer<typeof representativePostingListSchema>,
  page: number,
): RepresentativePosting[] {
  return response.list.map((item, index) => ({
    // 한 사람이 여러 포스팅을 올릴 수 있고 주소가 없을 수도 있어 쪽·순서로 구분.
    key: `${page}:${index}:${item.userIdx}`,
    handle: item.influencerId || (item.bigbirdNickname ?? ""),
    platform: item.platform,
    postingUrl:
      item.postingUrl && WEB_URL.test(item.postingUrl) ? item.postingUrl : null,
    isVideo: item.video,
    thumbnailUrl: item.thumbnailUrl,
    content: item.content,
    postedAt: item.postedAt,
    likeCount: item.likeCount,
    commentCount: item.commentCount,
  }));
}
