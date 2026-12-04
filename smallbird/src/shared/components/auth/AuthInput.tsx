import { cva } from "class-variance-authority";

import { cn } from "@/shared/lib";
import { Input } from "@/shared/ui/input";

import type { VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

/**
 * 인증 화면 입력창. 색·포커스·오류 모양은 `Input`을 그대로 쓰고, 회원 시안의 높이·모서리만 덮어 씀.
 * `Input`에는 비활성 모양이 없어 회원 시안의 비활성 배경·글자색을 둠.
 */

const authInputVariants = cva(
  [
    "h-11 shrink-0 rounded-lg",
    "disabled:bg-hover disabled:text-gray-500 disabled:placeholder:text-gray-500",
  ],
  {
    variants: {
      state: {
        default: "",
        success: "border-primary",
        // 빨간 테두리는 `Input`이 aria-invalid로 그림
        error: "",
      },
    },
    defaultVariants: { state: "default" },
  },
);

/** `state`는 테두리 색만 바꾸고, 메시지는 호출하는 쪽이 렌더함. */
export interface AuthInputProps
  extends ComponentProps<"input">, VariantProps<typeof authInputVariants> {}

export function AuthInput({ state, className, ...props }: AuthInputProps) {
  return (
    <Input
      {...props}
      aria-invalid={state === "error" || undefined}
      className={cn(authInputVariants({ state }), className)}
    />
  );
}
