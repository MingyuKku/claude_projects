import { useEffect, useRef, useState } from "react";

import type { RefObject } from "react";

/** 표시가 이만큼 내려온 뒤 손을 떼면 새로고침함. */
export const PULL_TO_REFRESH_THRESHOLD = 96;
// 갱신이 눈 깜짝할 사이에 끝나도 표시가 번쩍이고 사라지지 않게 이만큼은 보여 줌.
const MIN_REFRESHING_MS = 600;
const MAX_DISTANCE = 136;
// 브라우저가 늘여 주지 않을 때(Android 등) 손가락이 움직인 거리 대비 표시가 내려오는 비율과, 기준을 넘은 뒤의 저항.
const PULL_RATIO = 0.5;
const OVER_THRESHOLD_RATIO = 0.4;
// 세로로 이만큼 움직여야 당기기로 봄. 탭·가로 넘기기와 구분함.
const ENGAGE_DISTANCE = 8;
const PULL_REFRESH_AREA_ATTRIBUTE = "data-pull-refresh-area";

/**
 * 셸 본문(`<main>`)은 고정하고 안쪽 영역만 스크롤하는 화면에서, 목록·빈 안내·로딩이 그려지는 자리에 펼쳐 붙임.
 * 본문 안에 이 자리가 있으면 그 안에서 시작한 손짓만 받아 고정 툴바·하단 바를 당겨도 새로고침되지 않음.
 */
export const pullRefreshAreaProps = { [PULL_REFRESH_AREA_ATTRIBUTE]: "" };

const TEXT_INPUT_SELECTOR =
  "textarea, select, input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=reset], [type=range], [type=file], [type=color], [type=image])";

export type PullToRefreshPhase = "idle" | "pulling" | "ready" | "refreshing";

interface UsePullToRefreshOptions {
  /** 손짓을 받을 영역. 이 안의 스크롤 영역이 모두 맨 위에 멈춰 있을 때만 당겨짐. */
  containerRef: RefObject<HTMLElement | null>;
  /**
   * 당긴 양과 위치를 CSS 변수로 받을 표시 요소(하위 요소는 상속으로 받음).
   * - `--ptr-top`·`--ptr-left`·`--ptr-width`: 새로고침 자리의 위치·폭(px)
   * - `--ptr-distance`: 내려온 거리(px)
   * - `--ptr-progress`: 기준까지 0~1, 기준에서 원호가 닫힘
   * - `--ptr-turn`: 기준 대비 당긴 비율. 기준을 넘어도 계속 커져 회전이 끊기지 않음
   */
  indicatorRef: RefObject<HTMLElement | null>;
  isEnabled: boolean;
  /** 갱신을 시작함. Promise를 돌려주면 그것이 끝날 때(실패 포함)까지 새로고침 표시를 유지함. */
  onRefresh: () => Promise<unknown> | void;
}

interface Gesture {
  startX: number;
  startY: number;
  /** 손가락 아래에서 넘치는 세로 스크롤 영역. 브라우저가 늘인 양을 여기서 읽음. */
  scroller: HTMLElement | null;
  isEngaged: boolean;
  /** 브라우저가 스크롤 영역을 늘여 주는지(iOS). 그러면 손가락 거리 대신 늘어난 양을 따라가 내용과 같이 움직임. */
  isOverscrollDriven: boolean;
}

function isVerticalScroller(el: HTMLElement) {
  const { overflowY } = getComputedStyle(el);
  return overflowY === "auto" || overflowY === "scroll";
}

// 손가락 아래 스크롤 영역(안쪽 패널 포함)이 모두 정확히 맨 위여야 함. iOS는 맨 위에서 튕기는 동안 scrollTop이 음수라
// 관성으로 올라오다 튕기는 중에 다시 댄 손가락은 맨 위로 올리려는 스크롤이지 당기기가 아님.
function isRestingAtTop(target: EventTarget | null, container: HTMLElement) {
  for (
    let el = target instanceof Element ? target : null;
    el;
    el = el.parentElement
  ) {
    if (
      el instanceof HTMLElement &&
      el.scrollTop !== 0 &&
      isVerticalScroller(el)
    ) {
      return false;
    }
    if (el === container) return true;
  }
  return false;
}

function findOverflowingScroller(
  target: EventTarget | null,
  container: HTMLElement,
) {
  for (
    let el = target instanceof Element ? target : null;
    el;
    el = el.parentElement
  ) {
    if (
      el instanceof HTMLElement &&
      el.scrollHeight > el.clientHeight &&
      isVerticalScroller(el)
    ) {
      return el;
    }
    if (el === container) return null;
  }
  return null;
}

// 아이콘(SVG) 위를 눌러도 이벤트는 감싼 HTML 요소까지 올라오므로 그 요소에 리스너를 검.
function closestHtmlElement(target: EventTarget | null) {
  for (
    let el = target instanceof Element ? target : null;
    el;
    el = el.parentElement
  ) {
    if (el instanceof HTMLElement) return el;
  }
  return null;
}

const PULL_REFRESH_AREA_SELECTOR = `[${PULL_REFRESH_AREA_ATTRIBUTE}]`;

function findPullArea(target: EventTarget | null) {
  const area =
    target instanceof Element
      ? target.closest(PULL_REFRESH_AREA_SELECTOR)
      : null;
  return area instanceof HTMLElement ? area : null;
}

// 화면이 새로고침 자리를 정했으면 그 안에서 시작한 손짓만 받음. 정하지 않았으면 본문 전체가 자리임.
function isInPullArea(target: EventTarget | null, container: HTMLElement) {
  if (!container.querySelector(PULL_REFRESH_AREA_SELECTOR)) return true;
  return findPullArea(target) !== null;
}

// 표시가 새로고침 자리의 위쪽 끝에서 나오게 자리의 위치·폭을 넘김. 자리가 없으면 본문 맨 위(기본값)에 그림.
function placeIndicator(
  indicator: HTMLElement,
  area: HTMLElement | null,
  container: HTMLElement,
) {
  if (!area) {
    for (const name of ["--ptr-top", "--ptr-left", "--ptr-width"]) {
      indicator.style.removeProperty(name);
    }
    return;
  }
  const areaRect = area.getBoundingClientRect();
  const containerRect = container.getBoundingClientRect();
  indicator.style.setProperty(
    "--ptr-top",
    `${areaRect.top - containerRect.top}px`,
  );
  indicator.style.setProperty(
    "--ptr-left",
    `${areaRect.left - containerRect.left}px`,
  );
  indicator.style.setProperty("--ptr-width", `${areaRect.width}px`);
}

// 입력 중(가상 키보드가 떠 있을 수 있음)에는 새로고침으로 입력이 날아가지 않게 받지 않음.
function isEditing() {
  const el = document.activeElement;
  return (
    el instanceof HTMLElement &&
    (el.isContentEditable || el.matches(TEXT_INPUT_SELECTOR))
  );
}

function dragToDistance(movedY: number) {
  const distance = movedY * PULL_RATIO;
  if (distance <= PULL_TO_REFRESH_THRESHOLD) return distance;
  return Math.min(
    MAX_DISTANCE,
    PULL_TO_REFRESH_THRESHOLD +
      (distance - PULL_TO_REFRESH_THRESHOLD) * OVER_THRESHOLD_RATIO,
  );
}

function toPhase(distance: number): PullToRefreshPhase {
  return distance >= PULL_TO_REFRESH_THRESHOLD ? "ready" : "pulling";
}

/**
 * 안쪽 스크롤 영역용 당겨서 새로고침. 셸 화면은 문서가 스크롤되지 않아(문서 튕김도 꺼 둠) 브라우저 기본
 * 당겨서 새로고침이 없으므로 직접 받음. 터치에만 반응하고 리스너는 passive라 기본 스크롤을 막지 않음.
 * 당긴 양은 손가락이 움직일 때마다 React로 다시 그리지 않고 프레임마다 한 번 표시 요소의 CSS 변수로 씀.
 */
export function usePullToRefresh({
  containerRef,
  indicatorRef,
  isEnabled,
  onRefresh,
}: UsePullToRefreshOptions) {
  const [phase, setPhase] = useState<PullToRefreshPhase>("idle");
  const onRefreshRef = useRef(onRefresh);
  useEffect(() => {
    onRefreshRef.current = onRefresh;
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!isEnabled || !container) return;
    const options = { passive: true };
    let gesture: Gesture | null = null;
    let distance = 0;
    let currentPhase: PullToRefreshPhase = "idle";
    let paintFrame = 0;
    let isDisposed = false;
    // 관성 스크롤이 끝났는지. 스크롤 이벤트 뒤로 두 프레임 동안 조용해야 멈춘 것으로 봄.
    let isScrolling = false;
    let quietFrame = 0;

    function paint() {
      paintFrame = 0;
      const indicator = indicatorRef.current;
      if (!indicator) return;
      const turn = distance / PULL_TO_REFRESH_THRESHOLD;
      indicator.style.setProperty("--ptr-distance", String(distance));
      indicator.style.setProperty("--ptr-progress", String(Math.min(turn, 1)));
      indicator.style.setProperty("--ptr-turn", String(turn));
    }

    function update(next: number, nextPhase: PullToRefreshPhase) {
      distance = next;
      if (!paintFrame) paintFrame = requestAnimationFrame(paint);
      if (nextPhase !== currentPhase) {
        currentPhase = nextPhase;
        setPhase(nextPhase);
      }
    }

    // 손짓 중 손가락 아래 요소가 다시 그려져 DOM에서 빠지면 그 뒤 터치 이벤트가 영역까지 올라오지 않음.
    // 그래서 움직임·떼기 리스너는 손가락을 댄 요소에 직접 걸고, 손짓이 끝나면 뗌.
    let gestureTarget: HTMLElement | null = null;

    function bindGestureTarget(target: EventTarget | null) {
      unbindGestureTarget();
      gestureTarget = closestHtmlElement(target);
      gestureTarget?.addEventListener("touchmove", handleTouchMove, options);
      gestureTarget?.addEventListener("touchend", handleTouchEnd, options);
      gestureTarget?.addEventListener("touchcancel", reset, options);
    }

    function unbindGestureTarget() {
      gestureTarget?.removeEventListener("touchmove", handleTouchMove);
      gestureTarget?.removeEventListener("touchend", handleTouchEnd);
      gestureTarget?.removeEventListener("touchcancel", reset);
      gestureTarget = null;
    }

    function endGesture() {
      gesture = null;
      unbindGestureTarget();
    }

    function reset() {
      if (currentPhase === "refreshing") return;
      endGesture();
      update(0, "idle");
    }

    function handleScroll() {
      isScrolling = true;
      cancelAnimationFrame(quietFrame);
      quietFrame = requestAnimationFrame(() => {
        quietFrame = requestAnimationFrame(() => {
          isScrolling = false;
        });
      });
      if (gesture?.isEngaged) {
        const overscroll = Math.max(0, -(gesture.scroller?.scrollTop ?? 0));
        // 당기기 판정 순간에는 브라우저가 아직 늘이지 않아 scrollTop이 0일 수 있음. 그때 손가락 거리로 정해 두면 이후
        // 내용이 늘어나는 양과 표시가 벌어져 겹치므로, 늘어나기 시작하면 그때부터 늘어난 양을 따라감.
        if (gesture.isOverscrollDriven || overscroll > 0) {
          gesture.isOverscrollDriven = true;
          update(Math.min(overscroll, MAX_DISTANCE), toPhase(overscroll));
        }
      }
    }

    function canStartPull(event: TouchEvent, root: HTMLElement) {
      return (
        currentPhase !== "refreshing" &&
        !isScrolling &&
        event.touches.length === 1 &&
        !isEditing() &&
        isInPullArea(event.target, root) &&
        isRestingAtTop(event.target, root)
      );
    }

    function handleTouchStart(event: TouchEvent) {
      // 어떤 이유로든 지난 손짓이 정리되지 않았으면 표시가 남지 않게 먼저 지움.
      if (currentPhase === "pulling" || currentPhase === "ready") reset();
      const touch = event.touches[0];
      if (!touch || !container || !canStartPull(event, container)) {
        endGesture();
        return;
      }
      bindGestureTarget(event.target);
      if (indicatorRef.current) {
        placeIndicator(
          indicatorRef.current,
          findPullArea(event.target),
          container,
        );
      }
      gesture = {
        startX: touch.clientX,
        startY: touch.clientY,
        scroller: findOverflowingScroller(event.target, container),
        isEngaged: false,
        isOverscrollDriven: false,
      };
    }

    function handleTouchMove(event: TouchEvent) {
      const touch = event.touches[0];
      if (!gesture) return;
      if (event.touches.length !== 1 || !touch) {
        reset();
        return;
      }
      const movedX = touch.clientX - gesture.startX;
      const movedY = touch.clientY - gesture.startY;
      if (!gesture.isEngaged) {
        if (Math.max(Math.abs(movedX), Math.abs(movedY)) < ENGAGE_DISTANCE) {
          return;
        }
        // 위로 미는(내용 스크롤) 손짓과 가로 넘기기는 이번 손짓 동안 당기기로 보지 않음.
        if (movedY <= 0 || Math.abs(movedX) > movedY) {
          endGesture();
          return;
        }
        gesture.isEngaged = true;
        gesture.isOverscrollDriven = (gesture.scroller?.scrollTop ?? 0) < 0;
      }
      if (gesture.isOverscrollDriven) return;
      const next = dragToDistance(Math.max(0, movedY - ENGAGE_DISTANCE));
      update(next, toPhase(next));
    }

    function handleTouchEnd() {
      if (!gesture?.isEngaged) {
        endGesture();
        return;
      }
      if (distance < PULL_TO_REFRESH_THRESHOLD) {
        reset();
        return;
      }
      endGesture();
      update(PULL_TO_REFRESH_THRESHOLD, "refreshing");
      void finishRefresh(Promise.resolve(onRefreshRef.current()));
    }

    // 갱신이 실패해도 표시가 영원히 남지 않게 끝나면 항상 되돌림. 실패는 각 데이터 훅이 자기 화면에 보임.
    async function finishRefresh(refreshing: Promise<unknown>) {
      await Promise.allSettled([
        refreshing,
        new Promise((resolve) => setTimeout(resolve, MIN_REFRESHING_MS)),
      ]);
      if (isDisposed) return;
      update(0, "idle");
    }

    // scroll은 버블링하지 않아 안쪽 스크롤 영역의 이벤트를 받으려면 capture로 들어야 함.
    const scrollOptions = { passive: true, capture: true };
    container.addEventListener("scroll", handleScroll, scrollOptions);
    container.addEventListener("touchstart", handleTouchStart, options);
    return () => {
      isDisposed = true;
      container.removeEventListener("scroll", handleScroll, scrollOptions);
      container.removeEventListener("touchstart", handleTouchStart);
      unbindGestureTarget();
      cancelAnimationFrame(paintFrame);
      cancelAnimationFrame(quietFrame);
      setPhase("idle");
    };
  }, [containerRef, indicatorRef, isEnabled]);

  return { phase };
}
