import { useId, useMemo, useState } from "react";
import { toast } from "sonner";

import { FormField } from "@/shared/components/form-field";
import { KeywordInput } from "@/shared/components/keyword-input";
import { MediaViewer } from "@/shared/components/media-viewer";
import { RichTextEditor } from "@/shared/components/rich-text-editor";
import { ThumbnailUpload } from "@/shared/components/thumbnail-upload";
import { useTranslation } from "@/shared/i18n";
import { docToPlainText, plainTextToDoc } from "@/shared/lib/rich-text";
import { cn } from "@/shared/lib/utils";

import { checkImageFile, IMAGE_ACCEPT } from "../../../model/file-rules";
import {
  createPendingMedia,
  revokePendingMedia,
} from "../../../model/pending-media";
import {
  INTRO_TEXT_MAX_LENGTH,
  needsTitleHashtags,
} from "../../../model/step-completion";
import { useInvalidFields } from "../../../model/use-invalid-fields";
import { useRegisterWizardStore } from "../../../model/wizard-context";
import { toInvalidProps } from "../../fields/invalid";
import { DetailMediaField } from "./DetailMediaField";

import type { CampaignIntroDraft } from "@/entities/campaign";
import type { MediaViewerItem } from "@/shared/components/media-viewer";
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
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const intro = useRegisterWizardStore((state) => state.draft.intro);
  const platform = useRegisterWizardStore(
    (state) => state.draft.creator.platform,
  );
  const patchStepDraft = useRegisterWizardStore(
    (state) => state.patchStepDraft,
  );
  const invalid = useInvalidFields("intro");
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

  // 메인 이미지와 상세 이미지·동영상을 한 목록으로 묶어 뷰어에서 이전·다음으로 넘겨 봄.
  const detailOffset = intro.mainImage ? 1 : 0;
  const viewerItems: MediaViewerItem[] = [
    ...(intro.mainImage
      ? [
          {
            type: "image" as const,
            src: intro.mainImage.url,
            name: t("intro.mainImage.label"),
          },
        ]
      : []),
    ...intro.detailMedia.map((media, index) => ({
      type:
        media.mediaType === "VIDEO" ? ("video" as const) : ("image" as const),
      src: media.url,
      name: t(
        media.mediaType === "VIDEO"
          ? "intro.detailMedia.video"
          : "intro.detailMedia.image",
        { index: index + 1 },
      ),
    })),
  ];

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
            className={cn(
              "aspect-1200/630 transition-[border-color]",
              invalid.has("mainImage") && "border-destructive",
            )}
            imageFit="contain"
            imageUrl={intro.mainImage?.url}
            title={t("intro.mainImage.title")}
            description={t("intro.mainImage.description")}
            accept={IMAGE_ACCEPT}
            removeLabel={t("intro.mainImage.remove")}
            previewLabel={t("intro.mainImage.preview")}
            onPreview={() => setViewerIndex(0)}
            disabled={disabled || isUploading}
            onPickFile={handlePickMainImage}
            onRemove={handleRemoveMainImage}
          />
        </section>
        <DetailMediaField
          value={intro.detailMedia}
          onChangeValue={(detailMedia) => patch({ detailMedia })}
          onPreview={(index) => setViewerIndex(detailOffset + index)}
          disabled={disabled || isUploading}
          isInvalid={invalid.has("detailMedia")}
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
            {...toInvalidProps(invalid.has("description"))}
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
            {...toInvalidProps(invalid.has("notice"))}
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
            isInvalid={invalid.has("titleHashtags")}
          />
          <KeywordInput
            label={t("intro.hashtag.content")}
            value={intro.contentHashtags}
            onChangeValue={(contentHashtags) => patch({ contentHashtags })}
            placeholder={t("intro.hashtag.placeholder")}
            removeLabel={(keyword) => t("intro.hashtag.remove", { keyword })}
            disabled={disabled}
            isInvalid={invalid.has("contentHashtags")}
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
          isInvalid={invalid.has("contentHashtags")}
        />
      )}
      <MediaViewer
        items={viewerItems}
        index={
          viewerIndex !== null && viewerIndex < viewerItems.length
            ? viewerIndex
            : null
        }
        onChangeIndex={setViewerIndex}
        onClose={() => setViewerIndex(null)}
        title={t("intro.viewer.title")}
        downloadLabel=""
        closeLabel={tCommon("action.close")}
        prevLabel={tCommon("attachment.viewer.prev")}
        nextLabel={tCommon("attachment.viewer.next")}
      />
    </div>
  );
}
