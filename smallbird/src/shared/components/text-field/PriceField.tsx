import { useId } from "react";

import {
  fieldWithinInvalidBorderClassName,
  fieldWithinRingClassName,
} from "@/shared/lib/field-ring";
import { cn } from "@/shared/lib/utils";
import { Label } from "@/shared/ui/label";

import type { ComponentProps, ReactNode } from "react";

// Figma Text Field / Count(6958:57034, 옛 이름 Price). 라벨(medium) + 단위가 붙은 40px 필드 + 선택 버튼.
// 포커스 링은 입력이 아니라 필드 테두리에 그림.
interface PriceFieldProps extends Omit<ComponentProps<"input">, "children"> {
  label?: string;
  /** 라벨 뒤에 필수 표시(*)를 붙임. */
  isRequired?: boolean;
  unit: string;
  action?: ReactNode;
  /** 필수값 오류. 문구 없이 테두리를 빨갛게 하고(포커스 중에는 원래 테두리 + 빨간 링) 입력에 `aria-invalid`를 줌. */
  isInvalid?: boolean;
}

export function PriceField({
  label,
  isRequired = false,
  unit,
  action,
  isInvalid = false,
  id,
  disabled,
  className,
  ...props
}: PriceFieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div
      className={cn(
        "flex w-full flex-col gap-2",
        disabled && "opacity-50",
        className,
      )}
    >
      {label && (
        <Label htmlFor={inputId} className="gap-0.5">
          {label}
          {isRequired && (
            <span aria-hidden="true" className="font-semibold text-primary">
              *
            </span>
          )}
        </Label>
      )}
      <div className="flex items-center gap-2">
        <div
          className={cn(
            "flex h-10 min-w-0 flex-1 items-center rounded-md border border-input bg-background px-3 py-2",
            fieldWithinRingClassName,
            "transition-[box-shadow,border-color]",
            isInvalid && fieldWithinInvalidBorderClassName,
          )}
        >
          <input
            inputMode="numeric"
            {...props}
            aria-invalid={isInvalid || props["aria-invalid"]}
            id={inputId}
            disabled={disabled}
            className="min-w-0 flex-1 bg-transparent text-sm leading-5 text-ellipsis text-foreground outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed supports-[-webkit-touch-callout:none]:text-base"
          />
          <span className="shrink-0 pl-4 text-sm leading-5 text-foreground">
            {unit}
          </span>
        </div>
        {action}
      </div>
    </div>
  );
}
