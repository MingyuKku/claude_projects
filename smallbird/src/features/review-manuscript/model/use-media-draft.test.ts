import { act, renderHook } from "@testing-library/react";

import { serverApiV3 } from "@/shared/api";

import { MediaResyncedError, useMediaDraft } from "./use-media-draft";

import type { ManuscriptMedia } from "@/entities/campaign-progress";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApiV3: { get: vi.fn(), post: vi.fn() },
}));

const BASE = "/campaign/20/posting/10";
const PHOTO: ManuscriptMedia = {
  id: 1,
  index: 0,
  url: "https://cdn/a.png",
  fileName: "a.png",
  isVideo: false,
  duration: null,
};
const VIDEO: ManuscriptMedia = {
  id: 2,
  index: 1,
  url: "https://cdn/v.jpg",
  fileName: "v.mp4",
  isVideo: true,
  duration: null,
};

/** 서버 목록 응답(사진·영상 따로). */
function mockList(images: unknown[], videos: unknown[] = []) {
  return (path: string) =>
    path === `${BASE}/images`
      ? Promise.resolve(images)
      : path === `${BASE}/videos`
        ? Promise.resolve(videos)
        : Promise.reject(new Error(`unmocked ${path}`));
}

const PHOTO_ROW = {
  id: 1,
  imageIndex: 0,
  imageUrl: "https://cdn/a.png",
  fileName: "a.png",
};

beforeEach(() => {
  vi.mocked(serverApiV3.get).mockReset();
  vi.mocked(serverApiV3.post).mockReset();
  URL.createObjectURL = vi.fn(() => "blob:new");
  URL.revokeObjectURL = vi.fn();
});

/** 사진 하나를 새로 넣고 영상은 지운 상태(사진·영상 둘 다 보낼 것이 있음). */
function renderChanged() {
  const hook = renderHook(() => useMediaDraft([PHOTO, VIDEO]));
  act(() => {
    hook.result.current.add([new File(["b"], "b.png", { type: "image/png" })]);
    hook.result.current.remove("v2");
  });
  return hook;
}

describe("useMediaDraft.save", () => {
  it("사진 저장 뒤 영상 저장이 실패해도 서버 목록을 다시 읽어 그 목록으로 맞춘다", async () => {
    const { result } = renderChanged();
    vi.mocked(serverApiV3.post).mockImplementation(((path: string) =>
      path === `${BASE}/videos`
        ? Promise.reject(new Error("video failed"))
        : Promise.resolve({})) as never);
    vi.mocked(serverApiV3.get).mockImplementation(
      mockList([
        PHOTO_ROW,
        {
          id: 3,
          imageIndex: 1,
          imageUrl: "https://cdn/b.png",
          fileName: "b.png",
        },
      ]) as never,
    );
    const onSynced = vi.fn();

    await act(async () => {
      await expect(result.current.save(20, 10, onSynced)).rejects.toThrow(
        "video failed",
      );
    });
    expect(onSynced).toHaveBeenCalledWith([
      PHOTO,
      {
        id: 3,
        index: 1,
        url: "https://cdn/b.png",
        fileName: "b.png",
        isVideo: false,
        duration: null,
      },
    ]);
    expect(result.current.items.every((item) => "existing" in item)).toBe(true);
  });

  it("영상 저장이 실패하고 다시 읽기도 실패하면 원래 저장 오류를 올린다", async () => {
    const { result } = renderChanged();
    vi.mocked(serverApiV3.post).mockImplementation(((path: string) =>
      path === `${BASE}/videos`
        ? Promise.reject(new Error("video failed"))
        : Promise.resolve({})) as never);
    vi.mocked(serverApiV3.get).mockRejectedValue(new Error("refetch failed"));

    await act(async () => {
      await expect(result.current.save(20, 10, vi.fn())).rejects.toThrow(
        "video failed",
      );
    });
  });

  it("다시 읽기가 실패한 뒤 저장하면 아무것도 보내지 않고 먼저 맞춘 뒤 실패로 끝낸다", async () => {
    const { result } = renderChanged();
    vi.mocked(serverApiV3.post).mockResolvedValue({});
    vi.mocked(serverApiV3.get).mockRejectedValue(new Error("refetch failed"));
    const onSynced = vi.fn();

    await act(async () => {
      await expect(result.current.save(20, 10, onSynced)).rejects.toThrow(
        "refetch failed",
      );
    });
    vi.mocked(serverApiV3.post).mockClear();
    vi.mocked(serverApiV3.get).mockImplementation(
      mockList([PHOTO_ROW]) as never,
    );

    await act(async () => {
      await expect(result.current.save(20, 10, onSynced)).rejects.toThrow(
        MediaResyncedError,
      );
    });
    expect(serverApiV3.post).not.toHaveBeenCalled();
    expect(onSynced).toHaveBeenCalledWith([PHOTO]);
  });
});
