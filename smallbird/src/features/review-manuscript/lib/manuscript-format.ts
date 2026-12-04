/**
 * 플랫폼별 원고 모양(광고주 v2 `DraftLeftModal`·인플루언서 앱 `campaignguide/*Script.vue`와 같음).
 * - rich: 네이버 블로그. 제목 + element-tiptap HTML 본문.
 * - plain: 인스타그램·X·페이스북·릴스. 사진·동영상 + 글자 본문(인플루언서 앱 2200자).
 * - titledPlain: 유튜브·틱톡·쇼츠. 동영상 + 제목 + 글자 본문(인플루언서 앱 2000자).
 * 페이스북·릴스·쇼츠는 인플루언서 앱에 원고 화면이 없어 가까운 플랫폼과 같게 둠(내가 정함, 기획 확인 필요).
 */
export type ManuscriptFormat =
  | { kind: "rich" }
  | { kind: "plain"; bodyMaxLength: number }
  | { kind: "titledPlain"; bodyMaxLength: number };

const RICH_PLATFORMS = ["naver", "naver_blog", "blog"];
const PLAIN_PLATFORMS = ["instagram", "twitter", "x", "facebook", "reels"];
const TITLED_PLAIN_PLATFORMS = ["youtube", "tiktok", "tictoc", "shorts"];

const PLAIN: ManuscriptFormat = { kind: "plain", bodyMaxLength: 2200 };

/**
 * 서버 플랫폼 이름(대소문자 형식 미정)으로 정함. 값이 없거나 모르는 값이면 본문으로 정함:
 * HTML이면 서식 편집기, 아니면 글자(잘못 고르면 글자 원고에 태그가 섞이거나 HTML이 글자로 보임).
 */
export function getManuscriptFormat(
  platform: string | null,
  content: string,
): ManuscriptFormat {
  const code = platform?.toLowerCase() ?? "";
  if (RICH_PLATFORMS.includes(code)) return { kind: "rich" };
  if (PLAIN_PLATFORMS.includes(code)) return PLAIN;
  if (TITLED_PLAIN_PLATFORMS.includes(code))
    return { kind: "titledPlain", bodyMaxLength: 2000 };
  return /^\s*<[a-z]/i.test(content) ? { kind: "rich" } : PLAIN;
}
