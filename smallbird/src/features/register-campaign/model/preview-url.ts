const PROD_ADVERTISER_HOSTNAME = "client.bigbird.co.kr";
const STAGE_INFLUENCER_ORIGIN = "https://stage.bigbird.co.kr";
const PROD_INFLUENCER_ORIGIN = "https://bigbird.co.kr";

/** 로컬·stage 등 운영이 아닌 접속은 모두 stage 인플루언서 사이트를 연다. */
export function getInfluencerOrigin(hostname = window.location.hostname) {
  return hostname === PROD_ADVERTISER_HOSTNAME
    ? PROD_INFLUENCER_ORIGIN
    : STAGE_INFLUENCER_ORIGIN;
}

// /detail 은 끝 슬래시 없이 열면 서버가 http 로 리다이렉트하므로 처음부터 슬래시를 붙임.
export function buildInfluencerPreviewUrl(
  campaignCode: string,
  hostname?: string,
) {
  const url = new URL("/detail/", getInfluencerOrigin(hostname));
  url.searchParams.set("code", campaignCode);
  url.searchParams.set("previewMode", "true");
  return url.toString();
}
