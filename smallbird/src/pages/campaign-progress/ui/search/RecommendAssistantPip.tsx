import { useState } from "react";

import { RecommendAssistant } from "@/features/recommend-creators";
import { FloatingButton } from "@/shared/components/floating-button";
import { useTranslation } from "@/shared/i18n";

// PC의 AI 추천 도우미는 목록 왼쪽 아래 버튼으로 여닫는 떠 있는 창(PIP, 디자이너 캡션 2026-11-27).
// 추천 API가 없어 창은 인사말만 보이고 입력을 꺼 둠.
export function RecommendAssistantPip({ userName }: { userName: string }) {
  const { t } = useTranslation("features/recommend-creators");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="absolute -bottom-14.5 left-0 z-10 flex flex-col items-start gap-3">
      {isOpen && (
        <RecommendAssistant
          userName={userName}
          className="h-133.5 w-90.5 shadow-md"
        />
      )}
      <FloatingButton
        aria-label={t("title")}
        aria-expanded={isOpen}
        isActive={isOpen}
        onClick={() => setIsOpen((value) => !value)}
      />
    </div>
  );
}
