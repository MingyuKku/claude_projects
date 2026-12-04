import { FormField } from "@/shared/components/form-field";
import { ResponsiveSelect } from "@/shared/components/responsive-select";
import { SkeletonGroup } from "@/shared/components/skeleton-presets";
import { Skeleton } from "@/shared/ui/skeleton";

import { toInvalidProps } from "./invalid";

import type { ResponsiveSelectOption } from "@/shared/components/responsive-select";

export type SelectOption = ResponsiveSelectOption<number>;

interface OptionSelectProps {
  label: string;
  placeholder: string;
  options: readonly SelectOption[];
  value: number | null;
  onChangeValue: (value: number) => void;
  disabled?: boolean;
  /** 선택지를 불러오는 중. 라벨은 두고 선택 칸 자리에 스켈레톤을 그림. */
  isLoading?: boolean;
  /** 필수값 오류. 문구 없이 테두리만 빨갛게 함. */
  isInvalid?: boolean;
}

export function OptionSelect({
  label,
  placeholder,
  options,
  value,
  onChangeValue,
  disabled = false,
  isLoading = false,
  isInvalid,
}: OptionSelectProps) {
  return (
    <FormField label={label} isRequired>
      {(control) =>
        isLoading ? (
          <SkeletonGroup>
            <Skeleton className="h-10 w-full" />
          </SkeletonGroup>
        ) : (
          <ResponsiveSelect
            {...control}
            {...toInvalidProps(isInvalid)}
            disabled={disabled}
            label={label}
            placeholder={placeholder}
            options={options}
            value={value}
            onChangeValue={onChangeValue}
          />
        )
      }
    </FormField>
  );
}
