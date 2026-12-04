import { CREATOR_AGE_GROUPS } from "@/entities/campaign";

import type { CreatorAgeGroup } from "@/entities/campaign";

/**
 * "무관"(전체) 선택 규칙(P-30 ① 답 전 처리): 무관을 새로 고르면 다른 항목을 풀고, 다른 항목을 새로 고르면 무관을 풂.
 * `previous`는 바꾸기 전, `next`는 토글이 준 선택.
 */
export function applyAllOptionRule<T extends string>(
  previous: readonly T[],
  next: T[],
  allValue: T,
): T[] {
  const isAllAdded = next.includes(allValue) && !previous.includes(allValue);
  if (isAllAdded) return [allValue];
  const hasOthers = next.some((value) => value !== allValue);
  return hasOthers ? next.filter((value) => value !== allValue) : next;
}

const ALL_AGE_GROUP: CreatorAgeGroup = "ALL";
const SPECIFIC_AGE_GROUPS = CREATOR_AGE_GROUPS.filter(
  (ageGroup) => ageGroup !== ALL_AGE_GROUP,
);

/**
 * 연령대는 "무관"을 전체 선택으로 보임(스펙 §3 3단계). 값은 `["ALL"]` 하나로 두고, 화면에서만 모든 연령대가 눌린 것으로 펼침.
 * 서버가 5개가 모두 있으면 `["ALL"]`로 돌려주는 것과 같은 표현.
 */
export function toDisplayedAgeGroups(
  ageGroups: readonly CreatorAgeGroup[],
): CreatorAgeGroup[] {
  return ageGroups.includes(ALL_AGE_GROUP)
    ? [...CREATOR_AGE_GROUPS]
    : [...ageGroups];
}

/**
 * 연령대 토글 규칙. `previous`는 바꾸기 전 값(`["ALL"]` 가능), `next`는 펼쳐 보인 선택에서 토글이 준 선택.
 * 무관을 새로 고르면 전체, 전체에서 하나를 풀면 무관과 그 연령대가 함께 풀리고, 5개를 모두 고르면 무관이 됨.
 * 전체에서 무관을 다시 누르면 전체가 풀림.
 */
export function applyAgeGroupRule(
  previous: readonly CreatorAgeGroup[],
  next: readonly CreatorAgeGroup[],
): CreatorAgeGroup[] {
  const specific = next.filter((ageGroup) => ageGroup !== ALL_AGE_GROUP);
  if (previous.includes(ALL_AGE_GROUP)) {
    return next.includes(ALL_AGE_GROUP) ? specific : [];
  }
  if (next.includes(ALL_AGE_GROUP)) return [ALL_AGE_GROUP];
  return specific.length === SPECIFIC_AGE_GROUPS.length
    ? [ALL_AGE_GROUP]
    : specific;
}
