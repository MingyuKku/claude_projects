import { describe, expect, it } from "vitest";

import { groupChatMessages } from "./group-chat-messages";

import type { ChatMessageSource } from "./group-chat-messages";

interface Source extends ChatMessageSource {
  key: string;
}

const text = (
  key: string,
  messageIdx: number | null,
  body: string,
  isMine = false,
): Source => ({
  key,
  messageIdx,
  body,
  isMine,
  writeTime: "2026-12-08T11:30:00",
  attachment: null,
});

const image = (
  key: string,
  messageIdx: number,
  attachmentIdx: number,
  body: string,
): Source => ({
  ...text(key, messageIdx, body),
  attachment: {
    attachmentIdx,
    fileName: `${key}.png`,
    fileSize: 1024,
    fileType: "image/png",
  },
});

describe("groupChatMessages", () => {
  it("글 메시지는 원래 메시지를 그대로 돌려줌", () => {
    const hello = text("hello", 1, "안녕하세요");

    expect(groupChatMessages([hello])).toEqual([
      { type: "message", message: hello },
    ]);
  });

  it("같은 쪽이 이어 보낸 첨부는 앞 글 말풍선과 한 묶음이 됨", () => {
    const caption = text("caption", 1, "사진 보냅니다");
    const first = image("first", 2, 70, "https://cdn.example/first.png");
    const second = image("second", 3, 71, "https://cdn.example/second.png");

    const groups = groupChatMessages([caption, first, second]);

    expect(groups).toHaveLength(1);
    const [group] = groups;
    expect(group?.type).toBe("files");
    if (group?.type !== "files") return;
    expect(group.textMessage).toBe(caption);
    expect(group.row.messages.map((message) => message.id)).toEqual([2, 3]);
  });

  it("글과 첨부가 한 메시지면 말풍선의 원래 메시지는 그 첨부 메시지임", () => {
    // messageIdx가 없는 메시지는 -1부터 대체 id를 받아, 글이 달린 첨부(id 1)의 말풍선 id(-1)와 겹침.
    const unsaved = text("unsaved", null, "임시 메시지", true);
    const withCaption = image("withCaption", 1, 70, "사진 설명");

    const groups = groupChatMessages([unsaved, withCaption]);

    expect(groups[0]).toEqual({ type: "message", message: unsaved });
    const files = groups[1];
    expect(files?.type).toBe("files");
    if (files?.type !== "files") return;
    expect(files.textMessage).toBe(withCaption);
  });

  it("첨부만 보내면 말풍선 메시지가 없음", () => {
    const only = image("only", 5, 72, "https://cdn.example/only.png");

    const [group] = groupChatMessages([only]);

    expect(group?.type).toBe("files");
    if (group?.type !== "files") return;
    expect(group.textMessage).toBeNull();
  });
});
