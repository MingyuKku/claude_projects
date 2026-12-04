import { TextCounter } from "@/shared/components/text-field";
import { useTranslation } from "@/shared/i18n";
import { Input } from "@/shared/ui/input";

/** 시안 원고 제목 글자 수(0 / 34). 인플루언서 앱은 50자라 확인 필요, 서버 제한은 없음(확인 필요). */
const TITLE_MAX_LENGTH = 34;

interface ManuscriptTitleFieldProps {
  value: string;
  disabled: boolean;
  onChange: (value: string) => void;
}

export function ManuscriptTitleField({
  value,
  disabled,
  onChange,
}: ManuscriptTitleFieldProps) {
  const { t } = useTranslation("features/review-manuscript");
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="manuscript-editor-title" className="ds-text-sm-5-medium">
        {t("editor.title")}
        <span className="ds-text-sm-5-semibold text-primary"> *</span>
      </label>
      <div className="relative">
        <Input
          id="manuscript-editor-title"
          value={value}
          maxLength={TITLE_MAX_LENGTH}
          className="pr-16"
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        />
        <TextCounter
          length={value.length}
          maxLength={TITLE_MAX_LENGTH}
          className="absolute top-1/2 right-3 -translate-y-1/2"
        />
      </div>
    </div>
  );
}
