import { ChevronDown } from "lucide-react";
import { useState } from "react";

import { MEDIA_QUERY } from "@/shared/config";
import { useMediaQuery } from "@/shared/lib/use-media-query";
import { cn } from "@/shared/lib/utils";
import {
  Drawer,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@/shared/ui/drawer";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { ScrollArea } from "@/shared/ui/scroll-area";
import { selectTriggerVariants } from "@/shared/ui/select";

export interface ResponsiveSelectOption<TValue extends string | number> {
  value: TValue;
  label: string;
}

interface ResponsiveSelectProps<TValue extends string | number> {
  /** 바텀시트 제목과 목록 이름(화면 낭독기). */
  label: string;
  placeholder: string;
  options: readonly ResponsiveSelectOption<TValue>[];
  value: TValue | null;
  onChangeValue: (value: TValue) => void;
  /** 트리거에 적용됨. */
  className?: string;
  id?: string;
  disabled?: boolean;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
}

/** 항목 하나를 고르는 선택 칸. PC·TAB은 트리거 아래 팝오버, MO는 바텀시트로 열림. */
export function ResponsiveSelect<TValue extends string | number>({
  label,
  placeholder,
  options,
  value,
  onChangeValue,
  className,
  ...triggerProps
}: ResponsiveSelectProps<TValue>) {
  const isTabletUp = useMediaQuery(MEDIA_QUERY.tabletUp);
  const [isOpen, setIsOpen] = useState(false);

  const selected = options.find((option) => option.value === value);

  function handleSelect(nextValue: TValue) {
    onChangeValue(nextValue);
    setIsOpen(false);
  }

  const trigger = (
    <button
      {...triggerProps}
      type="button"
      aria-haspopup="listbox"
      aria-expanded={isOpen}
      className={cn(
        selectTriggerVariants(),
        // hover 배경은 공용 Select에 없음. 시안 확인 전까지 기존 선택 칸 모양을 유지함.
        "text-left transition-[color,background-color,border-color,box-shadow] hover:bg-accent disabled:opacity-50 disabled:hover:bg-background",
        className,
      )}
    >
      <span
        className={cn(
          "min-w-0 flex-1 truncate",
          !selected && "text-muted-foreground",
        )}
      >
        {selected?.label ?? placeholder}
      </span>
      <ChevronDown className="size-4 shrink-0" aria-hidden />
    </button>
  );

  const menu = (
    <ScrollArea
      type="auto"
      className="*:data-[slot=scroll-area-viewport]:max-h-72 [&>[data-slot=scroll-area-viewport]>div]:block!"
    >
      <div role="listbox" aria-label={label} className="flex flex-col">
        {options.map((option) => {
          const isSelected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              role="option"
              aria-selected={isSelected}
              className={cn(
                "flex min-h-9 w-full shrink-0 items-center rounded-sm px-2 py-1.5 text-left text-sm leading-5 text-foreground outline-none hover:bg-accent focus-visible:bg-accent",
                isSelected && "bg-accent",
              )}
              onClick={() => handleSelect(option.value)}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </ScrollArea>
  );

  if (isTabletUp) {
    return (
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-(--radix-popover-trigger-width) p-1"
        >
          {menu}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Drawer open={isOpen} onOpenChange={setIsOpen}>
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent className="px-4 pt-4 pb-6">
        <DrawerTitle className="sr-only">{label}</DrawerTitle>
        {menu}
      </DrawerContent>
    </Drawer>
  );
}
