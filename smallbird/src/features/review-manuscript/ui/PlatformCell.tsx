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

/** 서버 플랫폼 이름(형식 미정)이 아는 코드면 로고, 아니면 글자 그대로. */
export function PlatformCell({ platform }: { platform: string | null }) {
  const code = PLATFORM_ICONS.find((icon) => icon === platform?.toLowerCase());
  // inline-block: PC 표는 칸의 text-center로 가운데, TAB·MO 카드는 값 칸 정렬(오른쪽)을 따름.
  if (code) return <PlatformIcon platform={code} className="inline-block" />;
  return <>{platform ?? "-"}</>;
}
