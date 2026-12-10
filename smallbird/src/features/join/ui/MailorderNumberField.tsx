import { AuthInput, AuthSupportText, AuthText } from "@/shared/components/auth";
import { useTranslation } from "@/shared/i18n";

import {
  filterMailorderRegionInput,
  finalizeMailorderRegion,
  replaceMailorderPart,
  sanitizeMailorderPart,
} from "../lib/mailorder";
import {
  MAILORDER_REGION_INDEX,
  MAILORDER_REGION_MAX_LENGTH,
  MAILORDER_SERIAL_INDEX,
  MAILORDER_YEAR_INDEX,
} from "../model/constants";

import type { MailorderDigitIndex, MailorderParts } from "../lib/mailorder";

interface MailorderNumberFieldProps {
  parts: MailorderParts;
  onChangeParts: (parts: MailorderParts) => void;
}

/** 통신판매업 신고번호를 연도·지역·일련번호 세 칸으로 입력받음. */
export function MailorderNumberField({
  parts,
  onChangeParts,
}: MailorderNumberFieldProps) {
  const { t } = useTranslation("features/join");

  function handleChangeDigits(index: MailorderDigitIndex, value: string) {
    onChangeParts(
      replaceMailorderPart(parts, index, sanitizeMailorderPart(index, value)),
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-2.5">
        <AuthText size="md">{t("company.mailorderNumber")}</AuthText>
        <div className="flex w-full gap-2.5">
          <div className="h-11 min-w-0 flex-1">
            <AuthInput
              inputMode="numeric"
              aria-label={t("company.mailorderYear")}
              value={parts[MAILORDER_YEAR_INDEX]}
              onChange={(event) =>
                handleChangeDigits(MAILORDER_YEAR_INDEX, event.target.value)
              }
            />
          </div>
          <div className="h-11 min-w-0 flex-1">
            <AuthInput
              aria-label={t("company.mailorderRegion")}
              placeholder={t("company.regionPlaceholder")}
              value={parts[MAILORDER_REGION_INDEX]}
              maxLength={MAILORDER_REGION_MAX_LENGTH}
              onChange={(event) =>
                onChangeParts(
                  replaceMailorderPart(
                    parts,
                    MAILORDER_REGION_INDEX,
                    filterMailorderRegionInput(event.target.value),
                  ),
                )
              }
              onBlur={() =>
                onChangeParts(
                  replaceMailorderPart(
                    parts,
                    MAILORDER_REGION_INDEX,
                    finalizeMailorderRegion(parts[MAILORDER_REGION_INDEX]),
                  ),
                )
              }
            />
          </div>
          <div className="h-11 min-w-0 flex-1">
            <AuthInput
              inputMode="numeric"
              aria-label={t("company.mailorderSerial")}
              value={parts[MAILORDER_SERIAL_INDEX]}
              onChange={(event) =>
                handleChangeDigits(MAILORDER_SERIAL_INDEX, event.target.value)
              }
            />
          </div>
        </div>
      </div>
      <AuthSupportText>{t("company.regionHint")}</AuthSupportText>
    </div>
  );
}
