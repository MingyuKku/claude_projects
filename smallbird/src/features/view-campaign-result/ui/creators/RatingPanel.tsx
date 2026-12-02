import { SquareArrowOutUpRight } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { FEEDBACK_MAX_LENGTH, rateCreator } from "@/entities/campaign-progress";
import { CreatorPanel } from "@/entities/creator";
import { isApiError } from "@/shared/api";
import { Inform } from "@/shared/components/inform";
import { getCreatorName } from "@/shared/components/progress-list";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { TextField } from "@/shared/components/text-field";
import { useTranslation } from "@/shared/i18n";
import { Avatar, AvatarImage, AvatarPlaceholder } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { Separator } from "@/shared/ui/separator";

import { RatingStars } from "./RatingStars";

import type { CreatorPerformanceRow } from "@/entities/campaign-progress";

const CONFLICT_STATUS = 409;

interface RatingPanelProps {
  campaignIdx: number;
  row: CreatorPerformanceRow;
  onClose: () => void;
  onRated: () => void;
}

// 크리에이터 평가하기: 별점(필수) + 상세 피드백 300자(선택). 등록한 평가는 조회만(수정·삭제 불가).
export function RatingPanel({
  campaignIdx,
  row,
  onClose,
  onRated,
}: RatingPanelProps) {
  const { t } = useTranslation("features/view-campaign-result");
  const { t: tCommon } = useTranslation();
  const saved = row.rating;
  const [score, setScore] = useState(saved?.score ?? 0);
  const [feedback, setFeedback] = useState(saved?.feedback ?? "");
  const [isSending, setIsSending] = useState(false);
  const isEditable = saved === null;

  async function submit() {
    setIsSending(true);
    try {
      await rateCreator(campaignIdx, row.userIdx, { score, feedback });
      toast(t("rating.done"));
      onRated();
    } catch (error) {
      const isConflict = isApiError(error) && error.status === CONFLICT_STATUS;
      toast.error(
        isConflict ? t("rating.conflict") : tCommon("error.unexpected"),
      );
      // 이미 평가된 경우만 닫고 다시 읽음. 그 밖의 오류는 입력을 남겨 다시 보낼 수 있게 함.
      if (isConflict) onRated();
    } finally {
      setIsSending(false);
    }
  }

  return (
    <CreatorPanel
      title={t(saved ? "rating.viewTitle" : "rating.panelTitle")}
      onClose={onClose}
    >
      <ScrollPanel
        className="min-h-0 flex-1"
        contentClassName="flex flex-col gap-5 px-5 pt-5"
      >
        {/* 시안(14597:351416): 프로필 줄 80(아바타 가운데) 바로 아래 버튼 줄, 그 아래 구분선. */}
        <section className="flex flex-col">
          <div className="flex h-20 items-center gap-3">
            <Avatar size="xl">
              <AvatarImage src={row.profileImageUrl ?? undefined} alt="" />
              <AvatarPlaceholder />
            </Avatar>
            <div className="flex min-w-0 flex-col gap-1.5">
              <p className="truncate ds-text-lg-none-semibold">
                {getCreatorName(row)}
              </p>
              <p className="truncate ds-text-base-none-normal text-muted-foreground">
                @{row.handle}
              </p>
            </div>
          </div>
          <Button
            variant="outline-foreground"
            size="sm"
            disabled={!row.postingUrl}
            onClick={() =>
              row.postingUrl &&
              window.open(row.postingUrl, "_blank", "noopener,noreferrer")
            }
          >
            {t("rating.openPosting")}
            <SquareArrowOutUpRight />
          </Button>
        </section>
        <Separator />
        <section className="flex flex-col gap-3 tablet:gap-4">
          <h3 className="ds-text-sm-none-semibold">{t("rating.title")}</h3>
          <Inform
            variant="line"
            items={[{ id: "private", text: t("rating.private") }]}
          />
          <div className="flex justify-center rounded-md border p-4 tablet:px-4 tablet:py-5">
            <RatingStars
              value={score}
              onChange={isEditable ? setScore : undefined}
            />
          </div>
        </section>
        <label className="flex flex-col gap-2">
          <span className="ds-text-sm-5-medium">{t("rating.feedback")}</span>
          <TextField
            variant="count"
            isWide
            maxLength={FEEDBACK_MAX_LENGTH}
            placeholder={t("rating.feedbackPlaceholder")}
            value={feedback}
            readOnly={!isEditable}
            onChange={(event) => setFeedback(event.target.value)}
          />
        </label>
      </ScrollPanel>
      {isEditable && (
        <footer className="shrink-0 p-5">
          <Button
            className="w-full"
            disabled={score === 0 || isSending}
            onClick={() => void submit()}
          >
            {t("rating.submit")}
          </Button>
        </footer>
      )}
    </CreatorPanel>
  );
}
