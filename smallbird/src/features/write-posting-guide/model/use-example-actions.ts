import { tryit } from "radash";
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

interface UseExampleActionsInput {
  campaignIdx: number;
  /** null이면 가이드를 아직 만든 적 없어, 첫 예시 저장 전에 직접 작성으로 만듦. */
  guide: PostingGuide | null;
  onSaved: (guide: PostingGuide) => void;
  /** 여러 요청 중 일부만 성공했을 수 있어 서버 값을 다시 읽음. */
  onFailed: () => void;
}

/** 예시 카드 동작. 카드마다 바로 저장하는 API라 동작마다 서버에 보내고 받은 가이드로 화면을 바꿈. */
export function useExampleActions({
  campaignIdx,
  guide,
  onSaved,
  onFailed,
}: UseExampleActionsInput) {
  const { t } = useTranslation("features/write-posting-guide");
  const [isBusy, setIsBusy] = useState(false);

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
  function run(task: () => Promise<PostingGuide>): Promise<boolean> {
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
        toast.error(t("examples.toast.failed"));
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

  return {
    isBusy,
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
      void run(async () => {
        let saved: PostingGuide | null = null;
        for (const idx of await upload(files))
          saved = await appendPostingGuideExampleFile(
            campaignIdx,
            exampleIdx,
            idx,
          );
        if (!saved) throw new Error("no file uploaded");
        return saved;
      });
    },
    updateText: (
      exampleIdx: number,
      text: { title: string; comment: string },
    ) => run(() => updatePostingGuideExample(campaignIdx, exampleIdx, text)),
    removeCard: (exampleIdx: number) =>
      void run(() => deletePostingGuideExample(campaignIdx, exampleIdx)),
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
