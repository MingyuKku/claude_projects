/** 크리에이터별 성과 지표 6개. 수집 안 됐으면 null("-"). */
export interface CreatorPerformanceMetrics {
  view: number | null;
  engagement: number | null;
  comment: number | null;
  interaction: number | null;
  like: number | null;
  share: number | null;
}

export interface CreatorPerformanceRow {
  userIdx: number;
  handle: string;
  nickname: string | null;
  profileImageUrl: string | null;
  /** 서버 플랫폼 이름(형식 미정이라 그대로 둠). */
  platform: string | null;
  metrics: CreatorPerformanceMetrics;
  /** 첫 회차 포스팅 주소(http(s)만). */
  postingUrl: string | null;
  /** 이미 평가함(수정·삭제 불가). */
  rating: { score: number; feedback: string | null } | null;
}

export interface CreatorPerformanceList {
  rows: CreatorPerformanceRow[];
  hasMore: boolean;
}

export interface CreatorPerformanceQuery {
  campaignIdx: number;
  keyword: string;
  page: number;
  pageSize: number;
}

/** 별점 1~5, 피드백 300자(선택). */
export const RATING_MAX = 5;
export const FEEDBACK_MAX_LENGTH = 300;
