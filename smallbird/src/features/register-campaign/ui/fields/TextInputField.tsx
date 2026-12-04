import { FormField } from "@/shared/components/form-field";
import { Input } from "@/shared/ui/input";

import { toInvalidProps } from "./invalid";

import type { ComponentProps } from "react";

interface TextInputFieldProps extends Omit<
  ComponentProps<typeof Input>,
  "value" | "onChange"
> {
  label: string;
  value: string;
  onChangeValue: (value: string) => void;
  /** 입력값을 거르는 규칙(예: 숫자·하이픈만). */
  normalize?: (value: string) => string;
  /** 필수값 오류. 문구 없이 테두리만 빨갛게 함. */
  isInvalid?: boolean;
}

// 라벨(필수 *) + 한 줄 입력.
export function TextInputField({
  label,
  value,
  onChangeValue,
  normalize,
  isInvalid,
  className,
  ...inputProps
}: TextInputFieldProps) {
  return (
    <FormField label={label} isRequired>
      {(control) => (
        <Input
          {...control}
          {...inputProps}
          {...toInvalidProps(isInvalid)}
          className={className}
          value={value}
          onChange={(event) =>
            onChangeValue(
              normalize ? normalize(event.target.value) : event.target.value,
            )
          }
        />
      )}
    </FormField>
  );
}
