// 운영 광고주 사이트 호스트. biz 가 v3 접속 주소이고, client 는 옛 광고주 사이트 주소라 함께 운영으로 봄.
const PROD_ADVERTISER_HOSTNAMES = ["biz.bigbird.co.kr", "client.bigbird.co.kr"];
const STAGE_INFLUENCER_ORIGIN = "https://stage.bigbird.co.kr";
const PROD_INFLUENCER_ORIGIN = "https://bigbird.co.kr";

/**
 * 로컬·stage 등 운영이 아닌 접속은 모두 stage 인플루언서 사이트를 연다.
 * `originOverride`(로컬 개발에서 v2 개발 서버를 가리킬 때)가 있으면 그것을 우선함.
 */
export function getInfluencerOrigin(
  hostname = window.location.hostname,
  originOverride?: string,
) {
  if (originOverride) return originOverride;
  return PROD_ADVERTISER_HOSTNAMES.includes(hostname)
    ? PROD_INFLUENCER_ORIGIN
    : STAGE_INFLUENCER_ORIGIN;
}

// /detail 은 끝 슬래시 없이 열면 서버가 http 로 리다이렉트해 iframe 이 혼합 콘텐츠로 막히므로 처음부터 슬래시를 붙임.
// embed=true 는 모달 안에서 인플루언서 사이트의 상단 헤더와 하단 빈 띠를 숨김.
export function buildInfluencerPreviewUrl(
  campaignCode: string,
  hostname?: string,
  originOverride?: string,
) {
  const url = new URL(
    "/detail/",
    getInfluencerOrigin(hostname, originOverride),
  );
  url.searchParams.set("code", campaignCode);
  url.searchParams.set("previewMode", "true");
  url.searchParams.set("embed", "true");
  return url.toString();
}
