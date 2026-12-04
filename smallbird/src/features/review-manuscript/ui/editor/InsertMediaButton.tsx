import { ImagePlus } from "lucide-react";
import { useRef } from "react";

import { useTranslation } from "@/shared/i18n";
import { toggleVariants } from "@/shared/ui/toggle";

interface InsertMediaButtonProps {
  disabled?: boolean;
  onPick: (files: File[]) => void;
}

/** 본문에 사진·동영상 넣기(동영상은 썸네일 이미지로 들어감, v2와 같음). */
export function InsertMediaButton({
  disabled,
  onPick,
}: InsertMediaButtonProps) {
  const { t } = useTranslation("features/review-manuscript");
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        className={toggleVariants({ size: "sm" })}
        aria-label={t("editor.tool.insertMedia")}
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        <ImagePlus />
      </button>
      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        aria-hidden
        tabIndex={-1}
        accept="image/*,video/*"
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          if (files.length > 0) onPick(files);
        }}
      />
    </>
  );
}
