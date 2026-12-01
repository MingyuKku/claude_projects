/** 결과 8개 지표. 수집 안 됐으면 null("-")이고 실제 0과 구별함. */
export interface CampaignResultMetrics {
  participant: number | null;
  posting: number | null;
  view: number | null;
  engagement: number | null;
  comment: number | null;
  interaction: number | null;
  like: number | null;
  share: number | null;
}

export interface CampaignResult {
  metrics: CampaignResultMetrics;
  /** 마지막 수집 시각(한 번도 수집 안 했으면 null). */
  lastUpdatedAt: string | null;
}
