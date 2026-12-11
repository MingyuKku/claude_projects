import { useEffect } from "react";
import { toast } from "sonner";

import {
  CAMPAIGN_PLATFORM_ICON_NAMES,
  CREATOR_AGE_GROUPS,
  CREATOR_GENDERS,
  usePostingTopics,
} from "@/entities/campaign";
import { PlatformIcon } from "@/shared/components/platform-icon";
import { useTranslation } from "@/shared/i18n";
import { Card } from "@/shared/ui/card";

import {
  applyAgeGroupRule,
  applyAllOptionRule,
  toDisplayedAgeGroups,
} from "../../../model/all-option";
import {
  CAMPAIGN_PLATFORM_OPTIONS,
  getPlatformLabelKey,
} from "../../../model/platform";
import { needsTitleHashtags } from "../../../model/step-completion";
import { getTopicLabelKey } from "../../../model/topics";
import { useInvalidFields } from "../../../model/use-invalid-fields";
import { useRegisterWizardStore } from "../../../model/wizard-context";
import { ChoiceField } from "../../fields/ChoiceField";
import { MultiChoiceField } from "../../fields/MultiChoiceField";

import type { CampaignPlatform } from "@/entities/campaign";

// 3단계 크리에이터 조건. 플랫폼·성별은 하나, 연령대·주제는 여러 개.
// 숏츠·릴스는 브랜드형·공구형 모두 보임. 주제는 서버가 받는 9개(브랜드형 시안과 다름).
// 플랫폼은 5단계 필수 해시태그 칸을 정해서, 제목 칸이 없는 플랫폼으로 바꾸면 입력해 둔 제목 해시태그를 지움(스펙 register P-22 ② 답 전 처리).
export function CreatorStep() {
  const { t } = useTranslation("features/register-campaign");
  const creator = useRegisterWizardStore((state) => state.draft.creator);
  const productType = useRegisterWizardStore((state) => state.productType);
  const { topics: topicOptions, error } = usePostingTopics();
  const invalid = useInvalidFields("creator");
  const patchStepDraft = useRegisterWizardStore(
    (state) => state.patchStepDraft,
  );

  useEffect(() => {
    if (error) toast(t("toast.requestFailed"));
  }, [error, t]);

  // 서버 목록에 없는 주제(예전에 저장된 값)는 저장하면 400이라 목록이 오면 선택에서 뺌.
  useEffect(() => {
    if (!topicOptions) return;
    const available = creator.topics.filter((topic) =>
      topicOptions.includes(topic),
    );
    if (available.length !== creator.topics.length) {
      patchStepDraft("creator", { topics: available });
    }
  }, [topicOptions, creator.topics, patchStepDraft]);

  function handleChangePlatform(platform: CampaignPlatform) {
    patchStepDraft("creator", { platform });
    if (!needsTitleHashtags(platform)) {
      patchStepDraft("intro", { titleHashtags: [] });
    }
  }

  return (
    <Card className="ds-gap-4 ds-p-6">
      <ChoiceField
        label={t("creator.platform")}
        value={creator.platform}
        isInvalid={invalid.has("platform")}
        options={CAMPAIGN_PLATFORM_OPTIONS.map((platform) => ({
          value: platform,
          label: t(getPlatformLabelKey(platform, productType)),
          icon: (
            <PlatformIcon
              platform={CAMPAIGN_PLATFORM_ICON_NAMES[platform]}
              className="size-4"
            />
          ),
        }))}
        onChangeValue={handleChangePlatform}
      />
      <ChoiceField
        label={t("creator.gender.label")}
        value={creator.gender}
        isInvalid={invalid.has("gender")}
        options={CREATOR_GENDERS.map((gender) => ({
          value: gender,
          label: t(`creator.gender.${gender}`),
        }))}
        onChangeValue={(gender) => patchStepDraft("creator", { gender })}
      />
      <MultiChoiceField
        label={t("creator.ageGroup.label")}
        value={toDisplayedAgeGroups(creator.ageGroups)}
        isInvalid={invalid.has("ageGroups")}
        options={CREATOR_AGE_GROUPS.map((ageGroup) => ({
          value: ageGroup,
          label: t(`creator.ageGroup.${ageGroup}`),
        }))}
        onChangeValue={(ageGroups) =>
          patchStepDraft("creator", {
            ageGroups: applyAgeGroupRule(creator.ageGroups, ageGroups),
          })
        }
      />
      <MultiChoiceField
        label={t("creator.topic.label")}
        value={creator.topics}
        isInvalid={invalid.has("topics")}
        options={(topicOptions ?? []).map((topic) => ({
          value: topic,
          label: t(getTopicLabelKey(topic, productType)),
        }))}
        onChangeValue={(topics) =>
          patchStepDraft("creator", {
            topics: applyAllOptionRule(creator.topics, topics, "All"),
          })
        }
      />
    </Card>
  );
}
