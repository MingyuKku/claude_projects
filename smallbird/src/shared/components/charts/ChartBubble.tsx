import { cva } from "class-variance-authority";

import { packCircles } from "@/shared/lib";
import { cn } from "@/shared/lib/utils";

import type { ReactNode } from "react";

// 팔로워 구성 버블 시안(15295:513161): 크기별로 지름·배경이 바뀌고 글자는 모두 같음.
const bubbleVariants = cva(
  "flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-full ds-p-1.5 whitespace-nowrap",
  {
    variants: {
      size: {
        xxs: "size-13 bg-slate-300 text-foreground",
        xs: "size-16 bg-slate-400 text-background",
        sm: "size-18 bg-sky-300 text-background",
        md: "size-22 bg-sky-400 text-background",
        lg: "size-25 bg-primary text-background",
      },
    },
    defaultVariants: { size: "xxs" },
  },
);

export type ChartBubbleSize = "xxs" | "xs" | "sm" | "md" | "lg";

const BUBBLE_DIAMETER: Record<ChartBubbleSize, number> = {
  xxs: 52,
  xs: 64,
  sm: 72,
  md: 88,
  lg: 100,
};

export interface ChartBubbleItemProps {
  label: string;
  /** 이름 위에 그리는 아이콘(국기 등). */
  icon?: ReactNode;
  value: string;
  size?: ChartBubbleSize;
  className?: string;
}

// 이름이 원보다 길면 말줄임하고 전체 이름은 title로 보임.
export function ChartBubbleItem({
  label,
  icon,
  value,
  size = "xxs",
  className,
}: ChartBubbleItemProps) {
  return (
    <div className={cn(bubbleVariants({ size }), className)}>
      {icon}
      <div className="flex max-w-full min-w-0 flex-col items-center">
        <span title={label} className="max-w-full truncate ds-text-xs-4-normal">
          {label}
        </span>
        <span className="ds-text-xs-4-semibold">{value}</span>
      </div>
    </div>
  );
}

export interface ChartBubbleDatum extends Omit<
  ChartBubbleItemProps,
  "className"
> {
  id: string;
}

interface ChartBubbleProps {
  items: ChartBubbleDatum[];
  className?: string;
}

// Figma Chart / Bubble(7243:158321). 시안은 수동 배치라, 큰 원부터 중심에 모아 배치함.
export function ChartBubble({ items, className }: ChartBubbleProps) {
  if (items.length === 0) return null;
  const sorted = [...items].sort(
    (a, b) =>
      BUBBLE_DIAMETER[b.size ?? "xxs"] - BUBBLE_DIAMETER[a.size ?? "xxs"],
  );
  const circles = packCircles(
    sorted.map((item) => BUBBLE_DIAMETER[item.size ?? "xxs"] / 2),
  );
  const minX = Math.min(...circles.map((c) => c.x - c.r));
  const minY = Math.min(...circles.map((c) => c.y - c.r));
  const width = Math.max(...circles.map((c) => c.x + c.r)) - minX;
  const height = Math.max(...circles.map((c) => c.y + c.r)) - minY;
  return (
    <ul className={cn("relative", className)} style={{ width, height }}>
      {sorted.map(({ id, ...item }, index) => {
        const circle = circles[index];
        if (!circle) return null;
        return (
          <li
            key={id}
            className="absolute"
            style={{
              left: circle.x - circle.r - minX,
              top: circle.y - circle.r - minY,
            }}
          >
            <ChartBubbleItem {...item} />
          </li>
        );
      })}
    </ul>
  );
}
