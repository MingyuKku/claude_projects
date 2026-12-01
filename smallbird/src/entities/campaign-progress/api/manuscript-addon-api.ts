import useSWR from "swr";

import { serverApiV3 } from "@/shared/api";

import { manuscriptAddonSchema } from "../model/manuscript-addon";

const addonPath = (campaignIdx: number, path: string) =>
  `/campaign/${campaignIdx}/manuscript/${path}`;

/** 결제 안내(조회 전용). 이미 신청한 캠페인은 409. */
export async function fetchManuscriptAddon(campaignIdx: number) {
  return manuscriptAddonSchema.parse(
    await serverApiV3.get(addonPath(campaignIdx, "addon-preview")),
  );
}

/** 신청과 결제. 매칭 완료 인원(포스팅 등록 완료 제외) × 1인 요금을 한 번에 과금. 중복 신청·후속 처리 기간은 409. */
export async function applyManuscriptAddon(campaignIdx: number) {
  await serverApiV3.post(addonPath(campaignIdx, "addon-apply"));
}

/** 충전 뒤 돌아와 잔액이 바뀌므로 창 포커스에 다시 읽음(앱 기본값은 끔). */
export function useManuscriptAddon(campaignIdx: number) {
  const { data, error, mutate } = useSWR(
    ["campaign-progress", "manuscript-addon", campaignIdx] as const,
    ([, , idx]) => fetchManuscriptAddon(idx),
    { revalidateOnFocus: true },
  );
  return { addon: data, error, mutate };
}
