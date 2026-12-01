import { cva } from "class-variance-authority";
import { CircleAlert } from "lucide-react";

import { cn } from "@/shared/lib/utils";

import type { VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";

// Figma Inform(6925:65640): Type(Line/Filled) × Size(md/sm), 위·아래 구분선 선택.
const informVariants = cva("flex w-full flex-col", {
  variants: {
    variant: {
      line: "",
      filled: "rounded-lg border bg-muted/40",
    },
    size: {
      md: "ds-gap-5",
      sm: "gap-4",
    },
  },
  compoundVariants: [
    { variant: "filled", size: "md", className: "ds-p-5" },
    { variant: "filled", size: "sm", className: "gap-3.5 px-4 py-3" },
  ],
  defaultVariants: { variant: "line", size: "md" },
});

const SIZE_STYLES = {
  md: {
    container: "ds-gap-4",
    title: "text-base",
    list: "gap-2",
    row: "ds-text-sm-5-normal",
    icon: "size-4",
  },
  sm: {
    container: "ds-gap-3",
    title: "text-sm",
    list: "gap-1",
    row: "text-xs leading-4",
    icon: "size-3",
  },
} as const;

export interface InformItem {
  id: string;
  text: ReactNode;
}

interface InformProps extends VariantProps<typeof informVariants> {
  title?: ReactNode;
  items: InformItem[];
  hasLineTop?: boolean;
  hasLineBottom?: boolean;
  className?: string;
}

export function Inform({
  variant,
  size,
  title,
  items,
  hasLineTop = false,
  hasLineBottom = false,
  className,
}: InformProps) {
  const styles = SIZE_STYLES[size ?? "md"];
  return (
    <div className={cn(informVariants({ variant, size }), className)}>
      {hasLineTop && <hr className="border-border" />}
      <div className={cn("flex flex-col", styles.container)}>
        {title && (
          <p
            className={cn(
              styles.title,
              // text-* 가 줄 높이를 함께 정하므로 뒤에 둬야 시안의 leading-none 이 남음.
              "leading-none font-semibold text-foreground",
            )}
          >
            {title}
          </p>
        )}
        <ul className={cn("flex flex-col", styles.list)}>
          {items.map((item) => (
            <li
              key={item.id}
              className={cn(
                "flex items-start gap-1.5 text-muted-foreground",
                styles.row,
              )}
            >
              {/* 아이콘을 첫 줄 가운데에 맞춤(기기마다 행간이 달라 고정 여백을 쓰지 않음). */}
              <span className="flex h-[1lh] shrink-0 items-center">
                <CircleAlert aria-hidden className={styles.icon} />
              </span>
              <span className="min-w-0 flex-1">{item.text}</span>
            </li>
          ))}
        </ul>
      </div>
      {hasLineBottom && <hr className="border-border" />}
    </div>
  );
}
