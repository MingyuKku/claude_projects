import { useTranslation } from "@/shared/i18n";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

import { DEFAULT, HEADING_LEVELS } from "./toolbar-state";

import type { Editor } from "@/shared/lib/rich-text";

interface HeadingSelectProps {
  editor: Editor;
  /** 지금 문단 스타일(제목 단계 문자열, 본문이면 기본값). */
  value: string;
  disabled?: boolean;
  className?: string;
}

/** 문단 스타일(본문·제목 1~4). */
export function HeadingSelect({
  editor,
  value,
  disabled,
  className,
}: HeadingSelectProps) {
  const { t } = useTranslation("features/review-manuscript");
  return (
    <Select
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        const chain = editor.chain().focus();
        if (next === DEFAULT) chain.setParagraph().run();
        else
          chain
            .setHeading({
              level: Number(next) as (typeof HEADING_LEVELS)[number],
            })
            .run();
      }}
    >
      <SelectTrigger
        size="sm"
        className={className}
        aria-label={t("editor.tool.heading")}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={DEFAULT}>{t("editor.tool.paragraph")}</SelectItem>
        {/* 원고에 이미 있는 제목 5·6이면 칸이 '본문'으로 잘못 보이지 않게 그 단계를 보임(새로 고를 수는 없음). */}
        {value !== DEFAULT &&
          !HEADING_LEVELS.some((level) => String(level) === value) && (
            <SelectItem value={value} disabled>
              {t("editor.tool.headingLevel", { level: value })}
            </SelectItem>
          )}
        {HEADING_LEVELS.map((level) => (
          <SelectItem key={level} value={String(level)}>
            {t("editor.tool.headingLevel", { level })}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
