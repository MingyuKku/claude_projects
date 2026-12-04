import { z } from "zod";

import type { RichTextDoc } from "./plain-text";

/** 서식 원본(tiptap JSON) 응답 검사. 서버는 `type`이 "doc"인 객체인지만 보고 받은 그대로 돌려줌. */
export const richTextDocSchema = z.custom<RichTextDoc>(
  (value) =>
    typeof value === "object" &&
    value !== null &&
    "type" in value &&
    value.type === "doc",
);
