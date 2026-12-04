import { useState } from "react";

import { CreatorSheet } from "@/entities/creator";

import { ManuscriptEditorDialogs } from "./editor/ManuscriptEditorDialogs";

import type { ReactNode } from "react";

interface ManuscriptDetailSheetProps {
  isOpen: boolean;
  title: string;
  /** 에디터에 고친 내용이 있으면 Esc·바깥 클릭으로 닫기 전에 "원고 수정 취소"를 물음. */
  isDirty: boolean;
  onClose: () => void;
  className: string;
  children: ReactNode;
}

/** PC 원고 상세 드로어. 에디터 뒤로가기와 같은 나가기 확인을 드로어 닫기에도 씀. */
export function ManuscriptDetailSheet({
  isDirty,
  onClose,
  ...props
}: ManuscriptDetailSheetProps) {
  const [isLeaveOpen, setIsLeaveOpen] = useState(false);
  return (
    <>
      <CreatorSheet
        {...props}
        onClose={() => (isDirty ? setIsLeaveOpen(true) : onClose())}
      />
      <ManuscriptEditorDialogs
        isLeaveOpen={isLeaveOpen}
        onCancelLeave={() => setIsLeaveOpen(false)}
        onLeave={() => {
          setIsLeaveOpen(false);
          onClose();
        }}
      />
    </>
  );
}
