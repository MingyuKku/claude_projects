import { FormField } from "@/shared/components/form-field";
import { cn } from "@/shared/lib/utils";
import { ToggleGroup, ToggleGroupItem } from "@/shared/ui/toggle-group";

import { INVALID_GROUP_BORDER_CLASS_NAME, toInvalidProps } from "./invalid";

import type { ChoiceOption } from "./ChoiceField";

interface MultiChoiceFieldProps<T extends string> {
  label: string;
  value: readonly T[];
  options: readonly ChoiceOption<T>[];
  onChangeValue: (value: T[]) => void;
  /** 필수값 오류. 문구 없이 항목 테두리를 빨갛게 함. */
  isInvalid?: boolean;
}

// 여러 개 고르는 테두리 토글. 목록이 길면 줄바꿈함. 모두 풀어 비울 수 있고, 비면 필수값 오류로 막힘(스펙 §3 선택형 입력).
export function MultiChoiceField<T extends string>({
  label,
  value,
  options,
  onChangeValue,
  isInvalid,
}: MultiChoiceFieldProps<T>) {
  function handleValueChange(next: string[]) {
    onChangeValue(
      options.flatMap((option) =>
        next.includes(option.value) ? [option.value] : [],
      ),
    );
  }

  return (
    <FormField label={label} isRequired>
      {({ id }) => (
        <ToggleGroup
          id={id}
          type="multiple"
          variant="outline"
          spacing={2}
          className={cn("flex-wrap", INVALID_GROUP_BORDER_CLASS_NAME)}
          aria-label={label}
          {...toInvalidProps(isInvalid)}
          value={[...value]}
          onValueChange={handleValueChange}
        >
          {options.map((option) => (
            <ToggleGroupItem key={option.value} value={option.value}>
              {option.icon}
              {option.label}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      )}
    </FormField>
  );
}
