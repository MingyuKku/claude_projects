import { useCallback, useSyncExternalStore } from "react";

// 글자가 실제로 차지하는 폭(소수점). scrollWidth·clientWidth는 정수로 맞춰져, 다 보이는 글자도 1px 차이가 나거나
// 1px 안쪽으로 넘친 글자를 놓칠 수 있어 소수점 폭으로 다시 비교함. Range 크기를 못 재는 환경(jsdom)은 scrollWidth로 대신함.
function readTextWidth(element: HTMLElement) {
  const range = document.createRange();
  range.selectNodeContents(element);
  return typeof range.getBoundingClientRect === "function"
    ? range.getBoundingClientRect().width
    : element.scrollWidth;
}

/** 잘림을 재는 방향. 줄 수를 넘긴 줄은 아래로 숨고(height), 한 줄 말줄임은 옆으로 넘침(width). */
export type TruncateAxis = "height" | "width";

// 잘렸는지는 그려진 크기로만 알 수 있음. 한 줄 말줄임은 높이를 보지 않음: 행간이 글자 크기와 같으면 아래 획이
// 줄 밖으로 나와 다 보이는 글자도 scrollHeight가 더 큼.
function readIsTruncated(element: HTMLElement | null, axis: TruncateAxis) {
  if (element === null) return false;
  if (axis === "height") return element.scrollHeight > element.clientHeight;
  return readTextWidth(element) > element.getBoundingClientRect().width;
}

// 요소 크기가 바뀔 때(창 폭·칸 폭 변화) 다시 잼. 문구가 바뀌면 다시 그려지며 함께 다시 읽음.
export function useIsTruncated(
  element: HTMLElement | null,
  axis: TruncateAxis = "height",
) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (element === null || typeof ResizeObserver === "undefined") {
        return () => {};
      }
      const observer = new ResizeObserver(onChange);
      observer.observe(element);
      return () => observer.disconnect();
    },
    [element],
  );

  return useSyncExternalStore(
    subscribe,
    () => readIsTruncated(element, axis),
    () => false,
  );
}
