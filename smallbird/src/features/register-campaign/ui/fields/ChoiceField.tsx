import { FormField } from "@/shared/components/form-field";
import { cn } from "@/shared/lib/utils";
import { ToggleGroup, ToggleGroupItem } from "@/shared/ui/toggle-group";

import { INVALID_GROUP_BORDER_CLASS_NAME, toInvalidProps } from "./invalid";

import type { ReactNode } from "react";

export interface ChoiceOption<T extends string> {
  value: T;
  label: string;
  /** 이름 앞 아이콘(플랫폼 로고 등). */
  icon?: ReactNode;
  disabled?: boolean;
}

interface ChoiceFieldProps<T extends string> {
  label: string;
  value: T | null;
  options: readonly ChoiceOption<T>[];
  onChangeValue: (value: T) => void;
  /** 필수값 오류. 문구 없이 항목 테두리를 빨갛게 함. */
  isInvalid?: boolean;
}

// 하나만 고르는 테두리 토글(Figma Toggle Outlined). 다시 눌러도 해제하지 않음(스펙 §3 선택형 입력).
export function ChoiceField<T extends string>({
  label,
  value,
  options,
  onChangeValue,
  isInvalid,
}: ChoiceFieldProps<T>) {
  function handleValueChange(next: string) {
    const option = options.find((candidate) => candidate.value === next);
    if (option && option.value !== value) onChangeValue(option.value);
  }

  return (
    <FormField label={label} isRequired>
      {({ id }) => (
        <ToggleGroup
          id={id}
          type="single"
          variant="outline"
          spacing={2}
          className={cn("flex-wrap", INVALID_GROUP_BORDER_CLASS_NAME)}
          aria-label={label}
          {...toInvalidProps(isInvalid)}
          value={value ?? ""}
          onValueChange={handleValueChange}
        >
          {options.map((option) => (
            <ToggleGroupItem
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.icon}
              {option.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
    </FormField>
  );
}
