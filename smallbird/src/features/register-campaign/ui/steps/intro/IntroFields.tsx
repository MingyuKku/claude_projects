import { useId, useMemo } from "react";
import { toast } from "sonner";

import { FormField } from "@/shared/components/form-field";
import { KeywordInput } from "@/shared/components/keyword-input";
import { RichTextEditor } from "@/shared/components/rich-text-editor";
import { ThumbnailUpload } from "@/shared/components/thumbnail-upload";
import { useTranslation } from "@/shared/i18n";
import { docToPlainText, plainTextToDoc } from "@/shared/lib/rich-text";

import { checkImageFile, IMAGE_ACCEPT } from "../../../model/file-rules";
import {
  createPendingMedia,
  revokePendingMedia,
} from "../../../model/pending-media";
import {
  INTRO_TEXT_MAX_LENGTH,
  needsTitleHashtags,
} from "../../../model/step-completion";
import { useRegisterWizardStore } from "../../../model/wizard-context";
import { DetailMediaField } from "./DetailMediaField";

import type { CampaignIntroDraft } from "@/entities/campaign";
import type { RichTextEditorLabels } from "@/shared/components/rich-text-editor";
import type { RichTextDoc } from "@/shared/lib/rich-text";

const FILE_ERROR_KEYS = {
  type: "toast.fileType",
  size: "toast.fileSize",
} as const;

interface IntroFieldsProps {
  disabled?: boolean;
}

// 직접 작성 시안과 AI 결과 시안의 칸 구성이 달라, 둘 다 AI 결과 시안의 구성·순서로 통일함.
export function IntroFields({ disabled }: IntroFieldsProps) {
  const { t } = useTranslation("features/register-campaign");
  const { t: tCommon } = useTranslation();
  const mainImageLabelId = useId();
  const intro = useRegisterWizardStore((state) => state.draft.intro);
  const platform = useRegisterWizardStore(
    (state) => state.draft.creator.platform,
  );
  const patchStepDraft = useRegisterWizardStore(
    (state) => state.patchStepDraft,
  );
  const isUploading = useRegisterWizardStore(
    (state) => state.uploadProgress !== null,
  );

  const descriptionDoc = useMemo(
    () => intro.descriptionDoc ?? plainTextToDoc(intro.description),
    [intro.descriptionDoc, intro.description],
  );
  const noticeDoc = useMemo(
    () => intro.noticeDoc ?? plainTextToDoc(intro.notice),
    [intro.noticeDoc, intro.notice],
  );
  const editorLabels: RichTextEditorLabels = {
    toolbar: t("intro.editor.toolbar"),
    bold: t("intro.editor.bold"),
    color: t("intro.editor.color"),
    colorReset: t("intro.editor.colorReset"),
    colorOption: (color) => t("intro.editor.colorOption", { color }),
    link: t("intro.editor.link"),
    linkPlaceholder: t("intro.editor.linkPlaceholder"),
    linkSubmit: tCommon("action.confirm"),
    bulletList: t("intro.editor.bulletList"),
    orderedList: t("intro.editor.orderedList"),
    taskList: t("intro.editor.taskList"),
  };

  const patch = (value: Partial<CampaignIntroDraft>) =>
    patchStepDraft("intro", value);

  // 고르기만 하고 올리지는 않음. 저장할 때 올림(draft-saver).
  function handlePickMainImage(file: File) {
    const ruleError = checkImageFile(file);
    if (ruleError) {
      toast.error(t(FILE_ERROR_KEYS[ruleError]));
      return;
    }
    revokePendingMedia(intro.mainImage);
    patch({ mainImage: createPendingMedia(file) });
  }

  // 서버에는 서식을 뺀 글자를 보내므로 원본과 글자를 함께 바꿈.
  function handleChangeDescription(doc: RichTextDoc | null) {
    patch({ descriptionDoc: doc, description: docToPlainText(doc) });
  }

  function handleChangeNotice(doc: RichTextDoc | null) {
    patch({ noticeDoc: doc, notice: docToPlainText(doc) });
  }

  function handleRemoveMainImage() {
    revokePendingMedia(intro.mainImage);
    patch({ mainImage: null });
  }

  return (
    <div className="flex flex-col ds-gap-4">
      <div className="grid ds-gap-4 desktop:grid-cols-2 desktop:gap-5">
        <section
          aria-labelledby={mainImageLabelId}
          className="flex min-w-0 flex-col gap-2"
        >
          <p id={mainImageLabelId} className="flex gap-0.5 ds-text-sm-5-medium">
            {t("intro.mainImage.label")}
            <span aria-hidden className="ds-text-sm-5-semibold text-primary">
              *
            </span>
          </p>
          <ThumbnailUpload
            aria-labelledby={mainImageLabelId}
            className="aspect-1200/630"
            imageFit="contain"
            imageUrl={intro.mainImage?.url}
            title={t("intro.mainImage.title")}
            description={t("intro.mainImage.description")}
            accept={IMAGE_ACCEPT}
            removeLabel={t("intro.mainImage.remove")}
            disabled={disabled || isUploading}
            onPickFile={handlePickMainImage}
            onRemove={handleRemoveMainImage}
          />
        </section>
        <DetailMediaField
          value={intro.detailMedia}
          onChangeValue={(detailMedia) => patch({ detailMedia })}
          disabled={disabled || isUploading}
        />
      </div>
      <FormField
        label={t("intro.description.label")}
        isRequired
        disabled={disabled}
      >
        {(control) => (
          <RichTextEditor
            {...control}
            aria-label={t("intro.description.label")}
            value={descriptionDoc}
            onChangeValue={handleChangeDescription}
            maxLength={INTRO_TEXT_MAX_LENGTH}
            placeholder={t("intro.description.placeholder")}
            labels={editorLabels}
          />
        )}
      </FormField>
      <FormField label={t("intro.notice.label")} isRequired disabled={disabled}>
        {(control) => (
          <RichTextEditor
            {...control}
            aria-label={t("intro.notice.label")}
            value={noticeDoc}
            onChangeValue={handleChangeNotice}
            maxLength={INTRO_TEXT_MAX_LENGTH}
            placeholder={t("intro.notice.placeholder")}
            labels={editorLabels}
          />
        )}
      </FormField>
      {needsTitleHashtags(platform) ? (
        <>
          <KeywordInput
            label={t("intro.hashtag.title")}
            value={intro.titleHashtags}
            onChangeValue={(titleHashtags) => patch({ titleHashtags })}
            placeholder={t("intro.hashtag.placeholder")}
            removeLabel={(keyword) => t("intro.hashtag.remove", { keyword })}
            disabled={disabled}
          />
          <KeywordInput
            label={t("intro.hashtag.content")}
            value={intro.contentHashtags}
            onChangeValue={(contentHashtags) => patch({ contentHashtags })}
            placeholder={t("intro.hashtag.placeholder")}
            removeLabel={(keyword) => t("intro.hashtag.remove", { keyword })}
            disabled={disabled}
          />
        </>
      ) : (
        <KeywordInput
          label={t("intro.hashtag.single")}
          value={intro.contentHashtags}
          onChangeValue={(contentHashtags) => patch({ contentHashtags })}
          placeholder={t("intro.hashtag.placeholder")}
          removeLabel={(keyword) => t("intro.hashtag.remove", { keyword })}
          disabled={disabled}
        />
      )}
    </div>
  );
}
