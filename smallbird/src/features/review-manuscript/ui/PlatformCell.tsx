import { PlatformIcon } from "@/shared/components/platform-icon";

import type { PlatformIconName } from "@/shared/components/platform-icon";

const PLATFORM_ICONS: readonly PlatformIconName[] = [
  "instagram",
  "naver",
  "tiktok",
  "facebook",
  "youtube",
  "x",
];

// 서버는 X를 이름 바뀌기 전 코드 `twitter`로 줌(B-34, DB 값 그대로). 화면은 X로.
const ALIASES: Record<string, PlatformIconName> = { twitter: "x" };

/** 서버 플랫폼 이름(소문자 영문, B-34)이 아는 코드면 로고, 아니면 글자 그대로. */
export function PlatformCell({ platform }: { platform: string | null }) {
  const name = platform?.toLowerCase() ?? "";
  const code = ALIASES[name] ?? PLATFORM_ICONS.find((icon) => icon === name);
  // inline-block: PC 표는 칸의 text-center로 가운데, TAB·MO 카드는 값 칸 정렬(오른쪽)을 따름.
  if (code) return <PlatformIcon platform={code} className="inline-block" />;
  return <>{platform ?? "-"}</>;
}
