import { Palette } from "lucide-react";
import { useState } from "react";

import { fieldOpenRingClassName } from "@/shared/lib/field-ring";
import { RICH_TEXT_COLOR_ROWS } from "@/shared/lib/rich-text";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Separator } from "@/shared/ui/separator";
import { toggleVariants } from "@/shared/ui/toggle";

import type { ReactNode } from "react";

interface ColorPopoverProps {
  /** 지금 글자에 적용된 색. 없으면 기본 글자색. */
  value: string | null;
  onSelectColor: (color: string) => void;
  onResetColor: () => void;
  label: string;
  resetLabel: string;
  colorLabel: (color: string) => string;
  disabled?: boolean;
  /** 버튼 아이콘. 없으면 팔레트(글자색). */
  icon?: ReactNode;
}

export function ColorPopover({
  value,
  onSelectColor,
  onResetColor,
  label,
  resetLabel,
  colorLabel,
  disabled,
  icon,
}: ColorPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const selected = value?.toUpperCase() ?? null;

  function handleSelectColor(color: string) {
    onSelectColor(color);
    setIsOpen(false);
  }

  function handleResetColor() {
    onResetColor();
    setIsOpen(false);
  }

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        type="button"
        aria-label={label}
        disabled={disabled}
        className={cn(toggleVariants({ size: "sm" }), fieldOpenRingClassName)}
      >
        {icon ?? <Palette />}
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-auto flex-col gap-5">
        <div className="grid grid-cols-9 gap-2">
          {RICH_TEXT_COLOR_ROWS.flat().map((color) => (
            <button
              key={color}
              type="button"
              aria-label={colorLabel(color)}
              aria-pressed={selected === color}
              onClick={() => handleSelectColor(color)}
              className="flex size-6 items-center justify-center rounded-full border border-transparent outline-none focus-visible:ring-2 focus-visible:ring-primary aria-pressed:border-primary"
            >
              <span
                className="size-5 rounded-full border border-border"
                style={{ backgroundColor: color }}
              />
            </button>
          ))}
        </div>
        <div className="flex flex-col gap-3">
          <Separator />
          <Button
            type="button"
            variant="ghost-foreground"
            size="sm"
            className="self-start"
            onClick={handleResetColor}
          >
            <Palette />
            {resetLabel}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
