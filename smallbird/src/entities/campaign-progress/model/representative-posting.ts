/** 대표 포스팅 카드 한 장. 수집 안 된 지표는 null("-"). */
export interface RepresentativePosting {
  key: string;
  handle: string;
  /** 서버 플랫폼 이름(형식 미정이라 그대로 둠). */
  platform: string | null;
  /** http(s) 주소일 때만(크리에이터가 넣은 값). */
  postingUrl: string | null;
  isVideo: boolean;
  thumbnailUrl: string | null;
  content: string | null;
  postedAt: string | null;
  likeCount: number | null;
  commentCount: number | null;
}
