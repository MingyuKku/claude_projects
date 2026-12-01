import { Link } from "lucide-react";
import { useState } from "react";

import { fieldOpenRingClassName } from "@/shared/lib/field-ring";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { toggleVariants } from "@/shared/ui/toggle";

import type { FormEvent } from "react";

interface LinkPopoverProps {
  /** 커서가 있는 링크의 주소. 열 때 입력칸에 채움. */
  value: string | null;
  /** 주소를 넣으면 true. 쓸 수 없는 주소면 false를 돌려줘 팝오버를 닫지 않음. */
  onSubmitLink: (href: string) => boolean;
  label: string;
  placeholder: string;
  submitLabel: string;
  disabled?: boolean;
}

export function LinkPopover({
  value,
  onSubmitLink,
  label,
  placeholder,
  submitLabel,
  disabled,
}: LinkPopoverProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [href, setHref] = useState("");

  function handleOpenChange(open: boolean) {
    if (open) setHref(value ?? "");
    setIsOpen(open);
  }

  function handleSubmitLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (onSubmitLink(href)) setIsOpen(false);
  }

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        type="button"
        aria-label={label}
        disabled={disabled}
        className={cn(toggleVariants({ size: "sm" }), fieldOpenRingClassName)}
      >
        <Link />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80.25 p-1.5">
        <form className="flex gap-2" onSubmit={handleSubmitLink}>
          <Input
            // type="url"은 스킴 없는 주소(brand.com)를 브라우저가 막아서 쓰지 않음. https는 넣을 때 붙임.
            type="text"
            inputMode="url"
            aria-label={label}
            placeholder={placeholder}
            value={href}
            onChange={(event) => setHref(event.target.value)}
            className="flex-1"
          />
          <Button type="submit">{submitLabel}</Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}
