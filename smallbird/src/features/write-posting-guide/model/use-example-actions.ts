import { omit, tryit } from "radash";
import { useRef, useState } from "react";
import { toast } from "sonner";

import { uploadCampaignFile } from "@/entities/campaign";
import {
  appendPostingGuideExampleFile,
  createPostingGuideExample,
  deletePostingGuideExample,
  deletePostingGuideExampleFile,
  deletePostingGuideTimecode,
  savePostingGuideExampleFileOrder,
  savePostingGuideExampleOrder,
  savePostingGuideTimecode,
  startPostingGuide,
  updatePostingGuideExample,
} from "@/entities/campaign-progress";
import { isApiError } from "@/shared/api";
import { useTranslation } from "@/shared/i18n";

import type {
  PostingGuide,
  PostingGuideExample,
  PostingGuideMediaType,
} from "@/entities/campaign-progress";

/** 업로드 API 제한(`POST /v3/campaign/files`): 이미지 10MB, 동영상 500MB. */
const MAX_BYTES: Record<PostingGuideMediaType, number> = {
  IMAGE: 10 * 1024 * 1024,
  VIDEO: 500 * 1024 * 1024,
};

export interface ExampleText {
  title: string;
  comment: string;
}

/** 카드 안 추가하기로 고른, 아직 올리지 않은 이미지. */
export interface PendingExampleImage {
  key: string;
  file: File;
  url: string;
}

interface UseExampleActionsInput {
  campaignIdx: number;
  /** null이면 가이드를 아직 만든 적 없어, 첫 예시 저장 전에 직접 작성으로 만듦. */
  guide: PostingGuide | null;
  onSaved: (guide: PostingGuide) => void;
  /** 여러 요청 중 일부만 성공했을 수 있어 서버 값을 다시 읽음. */
  onFailed: () => void;
}

/**
 * 예시 카드 동작. 카드 추가·삭제·순서·구간은 바로 저장하고, 카드 제목·코멘트와 카드 안에 추가한 이미지는
 * 가지고 있다가 `flush`(임시저장·확정) 때 보냄.
 */
export function useExampleActions({
  campaignIdx,
  guide,
  onSaved,
  onFailed,
}: UseExampleActionsInput) {
  const { t } = useTranslation("features/write-posting-guide");
  const [isBusy, setIsBusy] = useState(false);
  const [texts, setTexts] = useState<Record<number, ExampleText>>({});
  const [pendingImages, setPendingImages] = useState<
    Record<number, PendingExampleImage[]>
  >({});

  async function ensureGuide() {
    if (guide !== null) return;
    try {
      await startPostingGuide(campaignIdx, "MANUAL");
    } catch (error) {
      if (!isApiError(error) || error.status !== 409) throw error;
    }
  }

  // 요청을 하나씩 차례로 보냄. 동시에 보내면 늦게 온 응답(이전 시점의 가이드)이 최신 화면을 덮음.
  const queue = useRef<Promise<void>>(Promise.resolve());
  const pendingCount = useRef(0);

  /** 저장했으면 true. 실패하면 알리고 서버 값을 다시 읽은 뒤 false. */
  function run(
    task: () => Promise<PostingGuide>,
    { isQuiet = false } = {},
  ): Promise<boolean> {
    pendingCount.current += 1;
    setIsBusy(true);
    let isSaved = false;
    queue.current = queue.current.then(async () => {
      const [error, saved] = await tryit(async () => {
        await ensureGuide();
        return task();
      })();
      pendingCount.current -= 1;
      if (pendingCount.current === 0) setIsBusy(false);
      if (error) {
        if (!isQuiet) toast.error(t("examples.toast.failed"));
        onFailed();
        return;
      }
      isSaved = true;
      onSaved(saved);
    });
    return queue.current.then(() => isSaved);
  }

  /** 용량을 넘는 파일은 빼고 알림. */
  function acceptFiles(files: File[], mediaType: PostingGuideMediaType) {
    const accepted = files.filter((file) => file.size <= MAX_BYTES[mediaType]);
    if (accepted.length < files.length)
      toast.error(t(`examples.toast.tooLarge.${mediaType}`));
    return accepted;
  }

  async function upload(files: File[]) {
    const indexes: number[] = [];
    // 서버 변환(동영상)이 오래 걸릴 수 있어 하나씩 올림.
    for (const file of files)
      indexes.push((await uploadCampaignFile(file)).attachmentIdx);
    return indexes;
  }

  function textOf(example: PostingGuideExample): ExampleText {
    return (
      texts[example.idx] ?? { title: example.title, comment: example.comment }
    );
  }

  function dropDrafts(exampleIdx: number) {
    pendingImages[exampleIdx]?.forEach((image) =>
      URL.revokeObjectURL(image.url),
    );
    setPendingImages((current) => omit(current, [exampleIdx]));
    setTexts((current) => omit(current, [exampleIdx]));
  }

  function removeImage(exampleIdx: number, key: string) {
    setPendingImages((current) => {
      const images = current[exampleIdx] ?? [];
      images
        .filter((image) => image.key === key)
        .forEach((image) => URL.revokeObjectURL(image.url));
      return {
        ...current,
        [exampleIdx]: images.filter((image) => image.key !== key),
      };
    });
  }

  /**
   * 가지고 있던 이미지와 제목·코멘트를 보냄. 하나씩 보낼 때마다 화면에 둔 값에서 빼서, 중간에 실패해도 다시 저장할 때
   * 이미 보낸 것을 또 보내지 않음. 실패하면 남은 것은 그대로 두고 throw.
   */
  async function flush() {
    const examples = guide?.examples ?? [];
    const changedTexts = examples.flatMap((example) => {
      const draft = texts[example.idx];
      if (!draft) return [];
      const text = { title: draft.title.trim(), comment: draft.comment.trim() };
      const isSame =
        text.title === example.title && text.comment === example.comment;
      return isSame ? [] : [{ exampleIdx: example.idx, text }];
    });
    const images = examples.flatMap((example) =>
      (pendingImages[example.idx] ?? []).map((image) => ({
        exampleIdx: example.idx,
        image,
      })),
    );
    if (changedTexts.length === 0 && images.length === 0) {
      await queue.current;
      return;
    }
    const isSaved = await run(
      async () => {
        let saved: PostingGuide | null = null;
        for (const { exampleIdx, image } of images) {
          const { attachmentIdx } = await uploadCampaignFile(image.file);
          saved = await appendPostingGuideExampleFile(
            campaignIdx,
            exampleIdx,
            attachmentIdx,
          );
          onSaved(saved);
          removeImage(exampleIdx, image.key);
        }
        for (const { exampleIdx, text } of changedTexts) {
          saved = await updatePostingGuideExample(
            campaignIdx,
            exampleIdx,
            text,
          );
          onSaved(saved);
          setTexts((current) => omit(current, [exampleIdx]));
        }
        if (!saved) throw new Error("nothing saved");
        return saved;
      },
      { isQuiet: true },
    );
    if (!isSaved) throw new Error("example save failed");
  }

  return {
    isBusy,
    textOf,
    changeText: (example: PostingGuideExample, patch: Partial<ExampleText>) =>
      setTexts((current) => ({
        ...current,
        [example.idx]: { ...textOf(example), ...patch },
      })),
    pendingImagesOf: (exampleIdx: number) => pendingImages[exampleIdx] ?? [],
    removePendingImage: removeImage,
    flush,
    /** 차례를 기다리는 예시 저장이 모두 끝나면 풀림(실패해도 풀림). */
    whenIdle: () => queue.current,
    /** 이미지는 고른 파일 전체로 카드 하나, 영상은 파일마다 카드 하나. */
    addCard: (picked: File[], mediaType: PostingGuideMediaType) => {
      const files = acceptFiles(picked, mediaType);
      if (files.length === 0) return;
      void run(async () => {
        const [first = 0, ...rest] = await upload(files);
        if (mediaType === "VIDEO") {
          let saved = await createPostingGuideExample(
            campaignIdx,
            first,
            "VIDEO",
          );
          for (const idx of rest)
            saved = await createPostingGuideExample(campaignIdx, idx, "VIDEO");
          return saved;
        }
        let saved = await createPostingGuideExample(
          campaignIdx,
          first,
          "IMAGE",
        );
        // 차례로 보내는 사이 화면의 가이드는 옛 값일 수 있어, 번호가 가장 큰(방금 만든) 이미지 카드를 고름.
        const created = saved.examples
          .filter((example) => example.mediaType === "IMAGE")
          .reduce<PostingGuideExample | null>(
            (latest, example) =>
              !latest || example.idx > latest.idx ? example : latest,
            null,
          );
        if (!created) return saved;
        for (const idx of rest)
          saved = await appendPostingGuideExampleFile(
            campaignIdx,
            created.idx,
            idx,
          );
        return saved;
      });
    },
    addFiles: (exampleIdx: number, picked: File[]) => {
      const files = acceptFiles(picked, "IMAGE");
      if (files.length === 0) return;
      const added = files.map((file) => ({
        key: crypto.randomUUID(),
        file,
        url: URL.createObjectURL(file),
      }));
      setPendingImages((current) => ({
        ...current,
        [exampleIdx]: [...(current[exampleIdx] ?? []), ...added],
      }));
    },
    removeCard: (exampleIdx: number) => {
      dropDrafts(exampleIdx);
      void run(() => deletePostingGuideExample(campaignIdx, exampleIdx));
    },
    removeFile: (exampleIdx: number, fileIdx: number) =>
      void run(() =>
        deletePostingGuideExampleFile(campaignIdx, exampleIdx, fileIdx),
      ),
    reorderCards: (exampleIdxList: number[]) =>
      void run(() => savePostingGuideExampleOrder(campaignIdx, exampleIdxList)),
    reorderFiles: (exampleIdx: number, fileIdxList: number[]) =>
      void run(() =>
        savePostingGuideExampleFileOrder(campaignIdx, exampleIdx, fileIdxList),
      ),
    saveTimecode: (
      exampleIdx: number,
      range: { start: string; end: string },
      timecodeIdx?: number,
    ) =>
      run(() =>
        savePostingGuideTimecode(campaignIdx, exampleIdx, range, timecodeIdx),
      ),
    removeTimecode: (exampleIdx: number, timecodeIdx: number) =>
      void run(() =>
        deletePostingGuideTimecode(campaignIdx, exampleIdx, timecodeIdx),
      ),
  };
}

export type ExampleActions = ReturnType<typeof useExampleActions>;
