import { useState } from "react";

import { cn } from "@/shared/lib/utils";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverTrigger,
} from "@/shared/ui/popover";

import { useIsTruncated } from "./use-is-truncated";

import type { PointerEvent, ReactNode } from "react";

// Tailwind가 클래스를 찾을 수 있게 완전한 이름으로 둠.
const LINE_CLAMP_CLASS_NAME = { 1: "line-clamp-1", 2: "line-clamp-2" } as const;

interface FullTextHintProps {
  /** 전체 보기에 띄울 글자. children이 없으면 칸에도 이 글자를 그림. */
  text: string;
  /** 칸에 그릴 내용(검색어 강조 등). 없으면 text. */
  children?: ReactNode;
  /** 보여 줄 최대 줄 수(overflow="clamp"일 때). 기본 1. */
  lines?: keyof typeof LINE_CLAMP_CLASS_NAME;
  /**
   * clamp: 글자 단위로 줄바꿈하고 `lines`줄까지 보임(기본).
   * ellipsis: 줄바꿈 없이 한 줄로 두고 끝을 말줄임(이미 truncate로 그리던 자리를 모양 그대로 둘 때).
   */
  overflow?: "clamp" | "ellipsis";
  /** 마우스 올리기로만 염. 줄 전체가 버튼인 자리처럼 누름을 감싼 요소에 넘겨야 할 때 씀. */
  isHoverOnly?: boolean;
  className?: string;
  /** 말줄임하는 안쪽 글자에 줄 클래스(글자 아래 잘림을 막는 여백 등). */
  textClassName?: string;
}

// 긴 이름은 `lines`줄(기본 한 줄)까지 보이고 넘치면 말줄임. 글자 단위로 줄바꿈한 뒤 한 줄만 보여 표·카드 칸이 얼마든 좁아질 수 있음
// (한 줄 고정(nowrap)이면 자동 표 배치에서 열이 이름 길이만큼 늘어남). 잘린 이름만 마우스를 올리거나(PC) 눌러서(MO·TAB 터치) 전체 이름을 보여 줌.
// 호버는 마우스 포인터만 반응해 터치 스크롤 중에 열리지 않고, 터치는 눌러서 여닫으며 바깥을 누르면 닫힘.
// 다 보이는 이름은 그냥 글자로 그려 버튼·포커스·손가락 커서를 두지 않음(눌러도 아무 일이 없는 버튼이 되므로).
export function FullTextHint({
  text,
  children,
  lines = 1,
  overflow = "clamp",
  isHoverOnly = false,
  className,
  textClassName,
}: FullTextHintProps) {
  const [open, setOpen] = useState(false);
  // 잘렸는지 재려면 그려진 요소가 필요해 ref 대신 state로 잡음(요소가 바뀌어도 다시 구독함).
  const [element, setElement] = useState<HTMLElement | null>(null);
  const isTruncated = useIsTruncated(
    element,
    overflow === "ellipsis" ? "width" : "height",
  );
  const wrapperClassName = cn("block w-full min-w-0 text-left", className);
  // 말줄임과 측정은 바깥(span·button)이 아니라 항상 안쪽 span이 맡음. WebKit은 button에 line-clamp를 적용하지 않아,
  // button을 재면 "안 잘림"이 나와 span ↔ button 전환이 끝없이 반복됨.
  const textNode = (
    <span
      ref={setElement}
      className={cn(
        overflow === "ellipsis"
          ? "block truncate"
          : [LINE_CLAMP_CLASS_NAME[lines], "break-all"],
        "group-focus-visible/full-text-hint:underline",
        textClassName,
      )}
    >
      {children ?? text}
    </span>
  );

  if (!isTruncated) {
    return <span className={wrapperClassName}>{textNode}</span>;
  }

  function handlePointerEnter(event: PointerEvent) {
    if (event.pointerType === "mouse") setOpen(true);
  }

  function handlePointerLeave(event: PointerEvent) {
    if (event.pointerType === "mouse") setOpen(false);
  }

  const content = (
    <PopoverContent
      // 호버로 여는 안내라 포커스를 가져오지 않음.
      onOpenAutoFocus={(event) => event.preventDefault()}
      // 열리는 애니메이션(위에서 내려옴)이 이름 아래쪽을 잠깐 덮어, 그 자리의 포인터를 가져가면 닫혔다 다시 열리기를
      // 반복함. 읽기만 하는 안내라 포인터를 받지 않게 함.
      className="pointer-events-none w-auto max-w-xs px-3 py-1.5 text-sm leading-5 break-all"
    >
      {text}
    </PopoverContent>
  );

  // 누름은 감싼 줄의 몫이라 버튼을 두지 않고 기준 위치(anchor)만 잡음.
  if (isHoverOnly) {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverAnchor asChild>
          <span
            className={wrapperClassName}
            onPointerEnter={handlePointerEnter}
            onPointerLeave={handlePointerLeave}
          >
            {textNode}
          </span>
        </PopoverAnchor>
        {content}
      </Popover>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          // 전역 CSS가 button에 주는 손가락 커서를 끔: PC는 올려서 보는 안내라 누르는 동작이 아님.
          className={cn(
            wrapperClassName,
            "group/full-text-hint cursor-default outline-none",
          )}
        >
          {textNode}
        </button>
      </PopoverTrigger>
      {content}
    </Popover>
  );
}
