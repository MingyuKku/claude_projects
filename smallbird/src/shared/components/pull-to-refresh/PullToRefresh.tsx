import { useRef } from "react";

import { cn, usePullToRefresh } from "@/shared/lib";
import { Spinner } from "@/shared/ui/spinner";

import type { CssVariableStyle } from "@/shared/lib";
import type { RefObject } from "react";

const ARC_RADIUS = 9;
const ARC_LENGTH = 2 * Math.PI * ARC_RADIUS;
const ARC_STYLE: CssVariableStyle = { "--ptr-dash": `${ARC_LENGTH}px` };

interface PullToRefreshProps {
  /** 손짓을 받을 영역. 표시는 이 영역 위쪽에 그려지므로 영역은 position이 있어야 함. */
  containerRef: RefObject<HTMLElement | null>;
  isEnabled: boolean;
}

function reloadPage() {
  window.location.reload();
}

export function PullToRefresh({ containerRef, isEnabled }: PullToRefreshProps) {
  const indicatorRef = useRef<HTMLDivElement>(null);
  const { phase } = usePullToRefresh({
    containerRef,
    indicatorRef,
    isEnabled,
    onRefresh: reloadPage,
  });
  const isDragging = phase === "pulling" || phase === "ready";

  if (!isEnabled) return null;

  return (
    <div
      ref={indicatorRef}
      aria-hidden
      className="pointer-events-none absolute top-(--ptr-top,0px) left-(--ptr-left,0px) z-30 flex h-40 w-(--ptr-width,100%) justify-center overflow-hidden"
    >
      <div
        className={cn(
          "flex size-10 translate-y-[calc(var(--ptr-distance,0)*1px-100%)] scale-[calc(0.6+var(--ptr-progress,0)*0.4)] items-center justify-center rounded-full bg-background text-primary opacity-(--ptr-progress,0) shadow-md will-change-transform",
          !isDragging &&
            "transition-[translate,scale,opacity] duration-200 ease-out motion-reduce:transition-none",
        )}
      >
        {phase === "refreshing" ? (
          <Spinner aria-hidden className="size-5" />
        ) : (
          <svg
            viewBox="0 0 24 24"
            className="size-5 rotate-[calc(var(--ptr-turn,0)*270deg-90deg)]"
          >
            <circle
              cx="12"
              cy="12"
              r={ARC_RADIUS}
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeDasharray={ARC_LENGTH}
              className="[stroke-dashoffset:calc(var(--ptr-dash)*(1-var(--ptr-progress,0)))]"
              style={ARC_STYLE}
            />
          </svg>
        )}
      </div>
    </div>
  );
}
