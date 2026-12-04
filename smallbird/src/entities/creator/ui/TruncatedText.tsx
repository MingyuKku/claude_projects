import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/ui/tooltip";

import type { ReactElement } from "react";

interface TruncatedTextProps {
  /** 툴팁에 보일 전체 글자. */
  text: string;
  /** 말줄임하는 요소. 툴팁을 여는 자리가 됨. */
  children: ReactElement;
}

/** 표 칸에서 말줄임한 글자를 호버하면 전체를 툴팁으로 보임. */
export function TruncatedText({ text, children }: TruncatedTextProps) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>{children}</TooltipTrigger>
        <TooltipContent>{text}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
