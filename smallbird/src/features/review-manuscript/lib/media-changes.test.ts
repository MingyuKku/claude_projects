import { buildMediaChanges } from "./media-changes";

import type { EditableMedia } from "./media-changes";

const existing = (id: number, index: number, isVideo = false) => ({
  key: `m${String(id)}`,
  isVideo,
  url: `https://cdn/${String(id)}`,
  existing: { id, index, url: "", fileName: null, isVideo, duration: null },
});

describe("buildMediaChanges", () => {
  it("바뀐 것이 없으면 둘 다 null", () => {
    expect(
      buildMediaChanges([existing(1, 0), existing(2, 1, true)], []),
    ).toEqual({
      images: null,
      videos: null,
    });
  });

  it("새 파일·삭제·자리 이동을 사진·영상별로 나누고, 자리는 합친 목록 위치로 쓴다", () => {
    const photo = new File(["a"], "a.png", { type: "image/png" });
    const items: EditableMedia[] = [
      existing(2, 1, true),
      { key: "n1", isVideo: false, url: "blob:a", file: photo },
      existing(3, 2),
    ];
    const removed = [
      {
        id: 1,
        index: 0,
        url: "",
        fileName: null,
        isVideo: false,
        duration: null,
      },
    ];
    expect(buildMediaChanges(items, removed)).toEqual({
      images: {
        files: [photo],
        filesIndex: [1],
        delArr: [1],
        orderIndex: [],
      },
      videos: {
        files: [],
        filesIndex: [],
        delArr: [],
        orderIndex: [{ prevIndex: 1, nextIndex: 0 }],
      },
    });
  });
});
