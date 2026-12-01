import { Star } from "lucide-react";

import { RATING_MAX } from "@/entities/campaign-progress";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { toggleVariants } from "@/shared/ui/toggle";

interface RatingStarsProps {
  value: number;
  /** 없으면 조회만(등록한 평가). */
  onChange?: (score: number) => void;
  className?: string;
}

// 별 다섯 개(Toggle outline sm). 고른 점수까지 눌린 모양. 눌린 별의 색은 시안에 없어 Toggle의 눌림 모양을 씀.
export function RatingStars({ value, onChange, className }: RatingStarsProps) {
  const { t } = useTranslation("features/view-campaign-result");
  return (
    <div
      role="radiogroup"
      aria-label={t("rating.title")}
      className={cn("flex gap-2", className)}
    >
      {Array.from({ length: RATING_MAX }, (_, index) => {
        const score = index + 1;
        const isOn = score <= value;
        return (
          <button
            key={score}
            type="button"
            role="radio"
            aria-checked={score === value}
            aria-label={t("rating.score", { score })}
            data-state={isOn ? "on" : "off"}
            disabled={!onChange}
            className={cn(
              toggleVariants({ variant: "outline", size: "sm" }),
              "disabled:opacity-100",
            )}
            onClick={() => onChange?.(score)}
          >
            <Star className={cn(isOn && "fill-current")} aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
