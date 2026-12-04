// 글 비교 라이브러리(diff)는 이 파일에서만 직접 임포트함. 무거워서 공통 묶음(index)에 넣지 않고 경로로 부름.
import { diffArrays, diffWordsWithSpace } from "diff";

/** 비교한 조각. 양쪽에 다 있으면 `added`·`removed`가 모두 false. */
export interface DiffPart<T> {
  value: T;
  added: boolean;
  removed: boolean;
}

function toPart<T>(part: { value: T; added?: boolean; removed?: boolean }) {
  return {
    value: part.value,
    added: part.added ?? false,
    removed: part.removed ?? false,
  };
}

/** 글 목록(문단 등)을 항목 단위로 비교. */
export function diffTextLists(
  before: string[],
  after: string[],
): DiffPart<string[]>[] {
  return diffArrays(before, after).map(toPart);
}

/** 글을 단어 단위로 비교(공백 차이도 따로 나옴). */
export function diffWords(before: string, after: string): DiffPart<string>[] {
  return diffWordsWithSpace(before, after).map(toPart);
}
