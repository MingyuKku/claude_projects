import { POSTING_GUIDE_LIMITS } from "@/entities/campaign-progress";
import { FormField } from "@/shared/components/form-field";
import { TextField } from "@/shared/components/text-field";
import { useTranslation } from "@/shared/i18n";

import { ExampleSection } from "./examples/ExampleSection";

import type { ExampleActions } from "../model/use-example-actions";
import type { PostingGuideExample } from "@/entities/campaign-progress";

interface ExamplesPanelProps {
  contentGuide: string;
  onChangeContentGuide: (value: string) => void;
  examples: PostingGuideExample[];
  actions: ExampleActions;
  hasTimecodes: boolean;
  disabled?: boolean;
}

// 예시 이미지/영상 첨부 탭(시안 14165:273166): 콘텐츠 개요(필수, 300자) + 이미지·영상 예시 카드.
// 예시 카드는 동작마다 바로 저장(임시저장 버튼과 별개).
export function ExamplesPanel({
  contentGuide,
  onChangeContentGuide,
  examples,
  actions,
  hasTimecodes,
  disabled = false,
}: ExamplesPanelProps) {
  const { t } = useTranslation("features/write-posting-guide");
  const section = (type: "IMAGE" | "VIDEO") => (
    <ExampleSection
      type={type}
      examples={examples}
      actions={actions}
      disabled={disabled}
      hasTimecodes={hasTimecodes}
    />
  );

  return (
    <section
      aria-label={t("tab.examples")}
      className="flex flex-col gap-4 rounded-md border border-border bg-background p-3.75"
    >
      <FormField
        label={t("examples.contentGuide")}
        isRequired
        disabled={disabled}
      >
        {(control) => (
          <TextField
            {...control}
            variant="count"
            isWide
            textareaClassName="h-22"
            maxLength={POSTING_GUIDE_LIMITS.contentGuideLength}
            placeholder={t("examples.contentGuidePlaceholder")}
            value={contentGuide}
            onChange={(event) => onChangeContentGuide(event.target.value)}
          />
        )}
      </FormField>
      {section("IMAGE")}
      {section("VIDEO")}
    </section>
  );
}
