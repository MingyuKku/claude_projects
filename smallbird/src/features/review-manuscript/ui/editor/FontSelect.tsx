import { useTranslation } from "@/shared/i18n";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

import { DEFAULT, FONTS } from "./toolbar-state";

import type { Editor } from "@/shared/lib/rich-text";

interface FontSelectProps {
  editor: Editor;
  /** 지금 글꼴. 없으면 기본 글꼴. */
  value: string | null;
  disabled?: boolean;
}

/** 글꼴. 툴바 남는 폭을 채우되 글꼴 이름이 보이게 최소 너비를 둠. */
export function FontSelect({ editor, value, disabled }: FontSelectProps) {
  const { t } = useTranslation("features/review-manuscript");
  return (
    <Select
      value={value ?? DEFAULT}
      disabled={disabled}
      onValueChange={(next) => {
        const chain = editor.chain().focus();
        if (next === DEFAULT) chain.unsetFontFamily().run();
        else chain.setFontFamily(next).run();
      }}
    >
      <SelectTrigger
        size="sm"
        className="min-w-28 flex-1"
        aria-label={t("editor.tool.font")}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={DEFAULT}>{t("editor.tool.fontDefault")}</SelectItem>
        {/* 원고에 목록 밖 글꼴이 있으면 칸이 비지 않게 그 값을 그대로 보임. */}
        {value && !FONTS.includes(value) && (
          <SelectItem value={value}>{value}</SelectItem>
        )}
        {FONTS.map((font) => (
          <SelectItem key={font} value={font} style={{ fontFamily: font }}>
            {font}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
