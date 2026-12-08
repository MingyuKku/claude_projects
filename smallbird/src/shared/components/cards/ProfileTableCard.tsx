import { cn } from "@/shared/lib/utils";
import { Card } from "@/shared/ui/card";
import { Checkbox } from "@/shared/ui/checkbox";
import { Separator } from "@/shared/ui/separator";

import type { ComponentProps, ReactNode } from "react";

// Figma Card / Table / Mobile(7119:139040): 모바일에서 표 한 행을 카드로 보여 줌.
// 머리글(체크박스·프로필·버튼) 아래에 "항목명 | 값" 행을 48px 높이로 나열함.
export interface ProfileTableCardRow {
  id: string;
  label: ReactNode;
  value: ReactNode;
}

// 체크박스가 있으면 이름(checkboxLabel)을 꼭 받음(스크린 리더에서 이름 없는 체크박스가 되지 않게).
type ProfileTableCardCheckProps =
  | {
      isChecked?: boolean;
      onCheckedChange: (isChecked: boolean) => void;
      /** 고를 수 없는 행(예: 결제 대기가 아닌 매칭 행)의 체크박스를 끔. */
      isCheckDisabled?: boolean;
      checkboxLabel: string;
    }
  | {
      /** 없으면 체크박스를 그리지 않음(조회만 하는 목록). */
      isChecked?: never;
      onCheckedChange?: never;
      isCheckDisabled?: never;
      checkboxLabel?: never;
    };

type ProfileTableCardProps = ComponentProps<"div"> &
  ProfileTableCardCheckProps & {
    /** 이름 앞 프로필 이미지. 없으면 이름만 보임. */
    avatar?: ReactNode;
    name: ReactNode;
    description?: ReactNode;
    /** 오른쪽 위 버튼 묶음(`<Toggle variant="outline" size="sm">` 등) */
    actions?: ReactNode;
    /** 프로필 줄 아래 버튼 줄(시안 MO 크리에이터별 성과: 프로필과 12, 아래 16). */
    footer?: ReactNode;
    rows: ProfileTableCardRow[];
  };

export function ProfileTableCard({
  avatar,
  name,
  description,
  actions,
  footer,
  rows,
  isChecked = false,
  onCheckedChange,
  isCheckDisabled = false,
  checkboxLabel,
  className,
  ...props
}: ProfileTableCardProps) {
  return (
    <Card className={className} {...props}>
      <div
        className={cn(
          "flex items-center py-4 pr-4",
          !onCheckedChange && "pl-4",
        )}
      >
        {onCheckedChange && (
          <div className="flex h-12 items-center px-4">
            <Checkbox
              aria-label={checkboxLabel}
              checked={isChecked}
              disabled={isCheckDisabled}
              onCheckedChange={(state) => onCheckedChange(state === true)}
            />
          </div>
        )}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {avatar}
            <div className="flex min-w-0 flex-1 flex-col gap-1 text-base leading-none">
              {/* 줄 높이가 글자 크기와 같아 truncate가 g·y의 아래 획을 자르므로, 자르는 영역만 아래로 넓힘. */}
              <p className="-mb-1 truncate pb-1 font-medium text-foreground">
                {name}
              </p>
              {description && (
                <p className="-mb-1 truncate pb-1 text-muted-foreground">
                  {description}
                </p>
              )}
            </div>
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      </div>
      {footer && <div className="-mt-1 px-4 pb-4">{footer}</div>}
      <Separator className="mx-4 data-[orientation=horizontal]:w-auto" />
      <dl className="flex flex-col pt-2.5 pb-4 text-sm leading-4 text-foreground [&_[data-slot=badge]]:leading-4">
        {rows.map((row) => (
          <div key={row.id} className="flex h-12 items-center">
            <dt className="w-36 shrink-0 truncate px-4 font-semibold">
              {row.label}
            </dt>
            <dd className="flex min-w-0 flex-1 justify-end truncate px-4 text-right">
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
