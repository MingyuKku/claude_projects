// 글자색 팔레트(Figma Editor / Color Palette, 5줄 × 9칸). 서버 HTML 허용 목록과 같은 값이라 바꾸면 API 요구 명세(A-5.6)도 함께 고침.
export const RICH_TEXT_COLOR_ROWS = [
  [
    "#FFFFFF",
    "#DBECFD",
    "#FFE4E5",
    "#FFE9D8",
    "#FFF2B4",
    "#D6F6E9",
    "#CBF3F4",
    "#EAE8FD",
    "#FEE4F1",
  ],
  [
    "#C6C9D2",
    "#94C3FB",
    "#FDABAC",
    "#FFB185",
    "#FFC032",
    "#6BDCB5",
    "#63D7DD",
    "#C3B7FA",
    "#FDABD3",
  ],
  [
    "#8B92A1",
    "#2378F2",
    "#F8484C",
    "#FF502A",
    "#D49227",
    "#009A68",
    "#008996",
    "#8657F3",
    "#ED3E88",
  ],
  [
    "#383D4C",
    "#004DD1",
    "#CA1C22",
    "#B32E15",
    "#946220",
    "#006145",
    "#005B66",
    "#6228CF",
    "#C01453",
  ],
  [
    "#000000",
    "#1B3168",
    "#711B1D",
    "#852715",
    "#5B3B18",
    "#003E31",
    "#003C46",
    "#411C88",
    "#6F1936",
  ],
] as const;

const PALETTE = new Set<string>(RICH_TEXT_COLOR_ROWS.flat());

function toHex(value: string) {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value)?.[1];
  if (hex) {
    const digits = hex.length === 3 ? hex.replace(/./g, "$&$&") : hex;
    return `#${digits.toUpperCase()}`;
  }
  // 브라우저는 붙여 넣은 HTML의 색을 rgb()로 읽음. 불투명할 때만 같은 색으로 봄.
  const rgb =
    /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*(?:1|1\.0+)\s*)?\)$/i.exec(
      value,
    );
  if (!rgb) return null;
  const channels = rgb.slice(1, 4).map(Number);
  if (channels.some((channel) => channel > 255)) return null;
  return `#${channels
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}

/**
 * 팔레트에 있는 색이면 대문자 hex로, 없으면 null.
 * 서버는 HTML만 팔레트로 정리하고 원본(JSON)은 그대로 저장하므로, 붙여넣기 · 원본에서 먼저 맞춰 둘이 어긋나지 않게 함(API 요구 명세 A-5.6).
 */
export function toPaletteColor(value: unknown) {
  if (typeof value !== "string") return null;
  const hex = toHex(value.trim());
  return hex && PALETTE.has(hex) ? hex : null;
}
