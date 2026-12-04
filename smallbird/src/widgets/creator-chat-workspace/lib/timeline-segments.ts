import { groupAttachments } from "@/entities/inquiry";

import type { CreatorTimelineItem } from "../model/types";
import type {
  ConversationRow,
  InquiryMessageViewModel,
} from "@/entities/inquiry";

export type Segment =
  | { kind: "rows"; key: string; rows: ConversationRow[] }
  | Extract<CreatorTimelineItem, { kind: "offer" }>;

/** 이어진 말풍선은 첨부 묶음(groupAttachments)으로, 제안 카드는 제자리에 하나씩 둠. */
export function toSegments(items: CreatorTimelineItem[]): Segment[] {
  const segments: Segment[] = [];
  let run: InquiryMessageViewModel[] = [];
  const flush = () => {
    if (run.length === 0) return;
    segments.push({
      kind: "rows",
      key: `rows-${run[0]!.id}-${segments.length}`,
      rows: groupAttachments(run),
    });
    run = [];
  };
  for (const item of items) {
    if (item.kind === "offer") {
      flush();
      segments.push(item);
    } else if (!item.message.campaign) {
      run.push(item.message);
    }
  }
  flush();
  return segments;
}
