import type { CreatorFollowerMix } from "@/entities/creator";
import type { ChartBubbleSize } from "@/shared/components/charts";

/** 넘치면 마지막 자리를 `기타`(나머지 합)로 씀. */
export const FOLLOWER_MIX_MAX_BUBBLES = 10;
const BUBBLE_SIZES: ChartBubbleSize[] = ["lg", "md", "sm", "xs", "xs"];

export function getBubbleSize(rank: number): ChartBubbleSize {
  return BUBBLE_SIZES[rank] ?? "xxs";
}

/** 큰 비율부터. `code`가 null이면 기타. */
export function getFollowerMixBubbles(items: CreatorFollowerMix["items"]) {
  if (items.length <= FOLLOWER_MIX_MAX_BUBBLES) return items;
  const shown = items.slice(0, FOLLOWER_MIX_MAX_BUBBLES - 1);
  const rest = items
    .slice(FOLLOWER_MIX_MAX_BUBBLES - 1)
    .reduce((sum, item) => sum + item.ratio, 0);
  return [...shown, { code: null, ratio: rest }];
}

/** 화면 언어로 된 국가·언어 이름. 모르는 코드면 코드 그대로. */
export function getFollowerMixName(
  code: string,
  keyType: CreatorFollowerMix["keyType"],
  language: string,
) {
  try {
    return (
      new Intl.DisplayNames([language], {
        type: keyType === "country" ? "region" : "language",
      }).of(keyType === "country" ? code.toUpperCase() : code) ?? code
    );
  } catch {
    return code;
  }
}

// 버블 지름(px). 글자는 12px, 이름 칸은 안쪽 여백 6씩 뺀 폭.
const BUBBLE_DIAMETER: Record<ChartBubbleSize, number> = {
  lg: 100,
  md: 88,
  sm: 72,
  xs: 64,
  xxs: 52,
};
const FONT_SIZE = 12;
const LABEL_PADDING = 12;
// 글자 폭 어림값(em). 한중일 글자는 1, 그 밖은 0.6.
const WIDE_CHAR =
  /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uf900-\ufaff\uff00-\uffef]/;

function estimateEm(text: string) {
  return [...text].reduce(
    (sum, char) => sum + (WIDE_CHAR.test(char) ? 1 : 0.6),
    0,
  );
}

// 약자로 널리 알려진 나라만 약자로 바꾸고 나머지는 말줄임함.
const KNOWN_ABBREVIATIONS: Record<string, string> = {
  US: "US",
  GB: "UK",
  AE: "UAE",
};

/** 이름이 버블에 안 들어가면 널리 알려진 약자(`US`)를, 없으면 이름 그대로(말줄임). */
export function fitFollowerMixName(
  name: string,
  code: string,
  size: ChartBubbleSize,
) {
  const budget = (BUBBLE_DIAMETER[size] - LABEL_PADDING) / FONT_SIZE;
  if (estimateEm(name) <= budget) return name;
  return KNOWN_ABBREVIATIONS[code.toUpperCase()] ?? name;
}
