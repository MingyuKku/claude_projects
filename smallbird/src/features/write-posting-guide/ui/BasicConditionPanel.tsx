import { useMemo } from "react";

import { POSTING_GUIDE_LIMITS } from "@/entities/campaign-progress";
import { FormField } from "@/shared/components/form-field";
import { KeywordInput } from "@/shared/components/keyword-input";
import { RichTextEditor } from "@/shared/components/rich-text-editor";
import { useTranslation } from "@/shared/i18n";
import { docToPlainText, plainTextToDoc } from "@/shared/lib/rich-text";

import { MediaCountField } from "./MediaCountField";
import { ReferenceUrlField } from "./ReferenceUrlField";

import type { PostingGuideBasicCondition } from "@/entities/campaign-progress";
import type { RichTextEditorLabels } from "@/shared/components/rich-text-editor";
import type { RichTextDoc } from "@/shared/lib/rich-text";

interface BasicConditionPanelProps {
  condition: PostingGuideBasicCondition;
  onChange: (value: Partial<PostingGuideBasicCondition>) => void;
  /** 패널 안 "기본 조건 설정" 제목. 탭이 없는 AI 방식만 둠(직접 작성은 바로 위 탭 이름과 같음). */
  hasTitle: boolean;
  disabled?: boolean;
  /** 사진을 올릴 수 없는 플랫폼이라 사진 수(0)를 바꿀 수 없음. */
  isPhotoLocked: boolean;
}

// 기본 조건 설정(시안 Requirements Panel): 사진·영상 최소 개수, 필수 키워드(해시태그, 10개), 유의 사항(서식 에디터, 300자), 참고 URL.
export function BasicConditionPanel({
  condition,
  onChange,
  hasTitle,
  disabled,
  isPhotoLocked,
}: BasicConditionPanelProps) {
  const { t } = useTranslation("features/write-posting-guide");
  const { t: tCommon } = useTranslation();
  const noticeDoc = useMemo(
    () => condition.noticeDoc ?? plainTextToDoc(condition.notice),
    [condition.noticeDoc, condition.notice],
  );
  const editorLabels: RichTextEditorLabels = {
    toolbar: t("basic.editor.toolbar"),
    bold: t("basic.editor.bold"),
    color: t("basic.editor.color"),
    colorReset: t("basic.editor.colorReset"),
    colorOption: (color) => t("basic.editor.colorOption", { color }),
    link: t("basic.editor.link"),
    linkPlaceholder: t("basic.editor.linkPlaceholder"),
    linkSubmit: tCommon("action.confirm"),
    bulletList: t("basic.editor.bulletList"),
    orderedList: t("basic.editor.orderedList"),
    taskList: t("basic.editor.taskList"),
  };
  const removeLabel = (keyword: string) =>
    t("basic.removeKeyword", { keyword });

  return (
    <section
      aria-label={t("basic.title")}
      className="flex flex-col gap-4 rounded-md border border-border bg-background p-3.75"
    >
      {hasTitle && (
        <h3 className="ds-text-sm-none-semibold">{t("basic.title")}</h3>
      )}
      <div className="flex gap-5 tablet:gap-10 desktop:gap-12">
        <MediaCountField
          label={t("basic.photoCount")}
          unit={t("basic.photoUnit")}
          value={condition.minPhotoCount}
          maxDigits={POSTING_GUIDE_LIMITS.mediaCountDigits}
          onChangeValue={(minPhotoCount) => onChange({ minPhotoCount })}
          disabled={disabled || isPhotoLocked}
        />
        <MediaCountField
          label={t("basic.videoCount")}
          unit={t("basic.videoUnit")}
          value={condition.minVideoCount}
          maxDigits={POSTING_GUIDE_LIMITS.mediaCountDigits}
          onChangeValue={(minVideoCount) => onChange({ minVideoCount })}
          disabled={disabled}
        />
      </div>
      <KeywordInput
        label={t("basic.keywords")}
        placeholder={t("basic.keywordsPlaceholder")}
        value={condition.requiredKeywords}
        maxCount={POSTING_GUIDE_LIMITS.keywordCount}
        removeLabel={removeLabel}
        onChangeValue={(requiredKeywords) => onChange({ requiredKeywords })}
        disabled={disabled}
      />
      <FormField label={t("basic.notice")} disabled={disabled}>
        {(control) => (
          <RichTextEditor
            {...control}
            aria-label={t("basic.notice")}
            value={noticeDoc}
            onChangeValue={(doc: RichTextDoc | null) =>
              onChange({ noticeDoc: doc, notice: docToPlainText(doc) })
            }
            maxLength={POSTING_GUIDE_LIMITS.noticeLength}
            placeholder={t("basic.noticePlaceholder")}
            labels={editorLabels}
          />
        )}
      </FormField>
      <ReferenceUrlField
        value={condition.referenceUrls}
        onChangeValue={(referenceUrls) => onChange({ referenceUrls })}
        disabled={disabled}
      />
    </section>
  );
}
