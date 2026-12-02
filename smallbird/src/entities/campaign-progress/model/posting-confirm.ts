import { z } from "zod";

// 포스팅 확인(`GET /v3/campaign/{campaignIdx}/posting-confirm`·`POST …/{postingMapIdx}/approve`, Swagger V3-캠페인 2.2.4.12).

export const POSTING_STATUSES = ["WAITING", "REGISTERED", "APPROVED"] as const;
export type PostingStatus = (typeof POSTING_STATUSES)[number];

export function isPostingStatus(value: string): value is PostingStatus {
  return (POSTING_STATUSES as readonly string[]).includes(value);
}

const nullableString = z
  .string()
  .nullish()
  .transform((value) => value ?? null);
const metric = z
  .number()
  .nullish()
  .transform((value) => value ?? null);
const count = z
  .number()
  .int()
  .nullish()
  .transform((value) => value ?? 0);

const roundSchema = z.object({
  postingUrl: nullableString,
  publishedDate: nullableString,
  viewCount: metric,
  likeCount: metric,
  commentCount: metric,
  interactionCount: metric,
  engagementCount: metric,
  shareCount: metric,
  status: z
    .string()
    .nullish()
    .transform((value) => value ?? ""),
  postingMapIdx: metric,
  canOpenPosting: z
    .boolean()
    .nullish()
    .transform((value) => value ?? false),
  manuscriptMapId: metric,
});

export const postingConfirmListSchema = z.object({
  counts: z
    .object({
      totalCount: count,
      registeredCount: count,
      confirmedCount: count,
      resultPageAvailable: z
        .boolean()
        .nullish()
        .transform((value) => value ?? false),
    })
    .nullish(),
  list: z
    .array(
      z.object({
        userIdx: z.number().int(),
        /** 매칭 완료 제안(크리에이터 정보 패널 키, B-40). 없으면 null. */
        proposalIdx: z
          .number()
          .int()
          .nullish()
          .transform((value) => value ?? null),
        influencerId: z
          .string()
          .nullish()
          .transform((value) => value ?? ""),
        bigbirdNickname: nullableString,
        profileImgUrl: nullableString,
        rounds: z
          .array(roundSchema)
          .nullish()
          .transform((value) => value ?? []),
      }),
    )
    .nullish()
    .transform((value) => value ?? []),
  hasMore: z
    .boolean()
    .nullish()
    .transform((value) => value ?? false),
  needsAttention: z
    .boolean()
    .nullish()
    .transform((value) => value ?? false),
});

export interface PostingMetrics {
  view: number | null;
  engagement: number | null;
  comment: number | null;
  interaction: number | null;
  like: number | null;
  share: number | null;
}

/** 한 줄(PICK형은 크리에이터당 회차 1개라 첫 회차를 그 줄로 보임). */
export interface PostingRow {
  userIdx: number;
  /** 크리에이터 정보 패널 키. 없으면 null. */
  proposalIdx: number | null;
  handle: string;
  nickname: string | null;
  profileImageUrl: string | null;
  publishedAt: string | null;
  metrics: PostingMetrics;
  status: PostingStatus | null;
  rawStatus: string;
  /** 승인 키. 아직 URL을 등록하지 않았으면 null(승인 불가). */
  postingMapIdx: number | null;
  /** SNS 원문 주소(열 수 있을 때만). */
  postingUrl: string | null;
  /** 통합 채팅 키(5단계와 같음). 원고가 광고주에게 넘어오지 않았으면 null. */
  manuscriptMapId: number | null;
}

export interface PostingConfirmList {
  counts: { total: number; registered: number; confirmed: number };
  /** 완료 승인 1건 이상이면 결과 페이지를 열 수 있음(백엔드 확정 2026-11-24). */
  isResultAvailable: boolean;
  rows: PostingRow[];
  hasMore: boolean;
  needsAttention: boolean;
}
