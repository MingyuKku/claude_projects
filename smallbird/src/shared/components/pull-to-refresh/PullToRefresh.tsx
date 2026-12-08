import { useRef } from "react";

import { cn, usePullToRefresh } from "@/shared/lib";

import type { CssVariableStyle } from "@/shared/lib";
import type { RefObject } from "react";

const SPOKE_COUNT = 12;
const SPOKES = Array.from({ length: SPOKE_COUNT }, (_, index) => index);
const SPOKE_ANGLE = 360 / SPOKE_COUNT;
const SPOKE_INNER_RADIUS = 5;
const SPOKE_OUTER_RADIUS = 10;
const CENTER = 12;

function spokeStyle(index: number, isRefreshing: boolean): CssVariableStyle {
  // 당기는 동안은 당긴 만큼 갈래가 하나씩 나타나고, 새로고침 중에는 꼬리가 남게 갈래마다 농도를 다르게 함.
  const opacity = isRefreshing
    ? String(0.25 + (0.75 * index) / (SPOKE_COUNT - 1))
    : `clamp(0, calc(var(--ptr-progress, 0) * ${SPOKE_COUNT} - ${index}), 1)`;
  return { opacity };
}

interface PullToRefreshProps {
  /** 손짓을 받을 영역. 표시는 이 영역 위쪽에 그려지므로 영역은 position이 있어야 함. */
  containerRef: RefObject<HTMLElement | null>;
  isEnabled: boolean;
  /** 갱신을 시작함. Promise가 끝날 때까지 새로고침 표시를 유지함. */
  onRefresh: () => Promise<unknown> | void;
}

export function PullToRefresh({
  containerRef,
  isEnabled,
  onRefresh,
}: PullToRefreshProps) {
  const indicatorRef = useRef<HTMLDivElement>(null);
  const { phase } = usePullToRefresh({
    containerRef,
    indicatorRef,
    isEnabled,
    onRefresh,
  });
  const isDragging = phase === "pulling" || phase === "ready";
  const isRefreshing = phase === "refreshing";

  if (!isEnabled) return null;

  return (
    <div
      ref={indicatorRef}
      aria-hidden
      className="pointer-events-none absolute top-(--ptr-top,0px) left-(--ptr-left,0px) z-30 flex h-40 w-(--ptr-width,100%) justify-center overflow-hidden"
    >
      <div
        className={cn(
          "flex size-10 items-center justify-center text-primary opacity-(--ptr-progress,0) will-change-transform",
          // 새로고침 중에는 당긴 거리와 상관없이 영역 위쪽에 붙임. 놓으면 내용이 제자리로 돌아와 당겨 둔 빈자리가 사라지므로
          // 그 자리(기준 거리)에 두면 내용 한가운데를 가림.
          isRefreshing
            ? "translate-y-0"
            : "translate-y-[calc(var(--ptr-distance,0)*1px-100%)]",
          !isDragging &&
            "transition-[translate,opacity] duration-200 ease-out motion-reduce:transition-none",
        )}
      >
        <svg
          viewBox="0 0 24 24"
          className={cn(
            "size-9",
            isRefreshing
              ? "animate-spin [animation-timing-function:steps(12)] motion-reduce:animate-none"
              : "rotate-[calc(var(--ptr-turn,0)*90deg)]",
          )}
        >
          {SPOKES.map((index) => (
            <line
              key={index}
              x1={CENTER}
              y1={CENTER - SPOKE_INNER_RADIUS}
              x2={CENTER}
              y2={CENTER - SPOKE_OUTER_RADIUS}
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              transform={`rotate(${index * SPOKE_ANGLE} ${CENTER} ${CENTER})`}
              style={spokeStyle(index, isRefreshing)}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}
