import { useTranslation } from "@/shared/i18n";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

import { DEFAULT, FONT_SIZES } from "./toolbar-state";

import type { Editor } from "@/shared/lib/rich-text";

interface FontSizeSelectProps {
  editor: Editor;
  /** 지금 글자 크기(`16px`). 없으면 기본 크기. */
  value: string | null;
  disabled?: boolean;
}

/** 글자 크기(px). 인플루언서 앱과 같은 `font-size: Npx`로 저장됨. */
export function FontSizeSelect({
  editor,
  value,
  disabled,
}: FontSizeSelectProps) {
  const { t } = useTranslation("features/review-manuscript");
  return (
    <Select
      value={value ?? DEFAULT}
      disabled={disabled}
      onValueChange={(next) => {
        const chain = editor.chain().focus();
        if (next === DEFAULT) chain.unsetFontSize().run();
        else chain.setFontSize(next).run();
      }}
    >
      <SelectTrigger
        size="sm"
        className="w-auto shrink-0 ds-gap-2 tablet:min-w-20.5"
        aria-label={t("editor.tool.fontSize")}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={DEFAULT}>
          {t("editor.tool.fontSizeDefault")}
        </SelectItem>
        {/* 원고에 목록 밖 크기(15px 등)가 있으면 칸이 비지 않게 그 값을 그대로 보임. */}
        {value && !FONT_SIZES.some((size) => `${String(size)}px` === value) && (
          <SelectItem value={value}>{value.replace(/px$/, "")}</SelectItem>
        )}
        {FONT_SIZES.map((size) => (
          <SelectItem key={size} value={`${String(size)}px`}>
            {size}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
