import { useId, useState } from "react";

import { digitsOnly, isValidCompanyUrl } from "@/entities/account";
import {
  AuthHeader,
  AuthInput,
  AuthSupportText,
  AuthText,
  AuthTextButton,
} from "@/shared/components/auth";
import { useTranslation } from "@/shared/i18n";

import {
  uploadCompanyRegistration,
  uploadMailorderBusiness,
} from "../api/join-api";
import {
  canProceedFromCompany,
  resolveInputState,
  resolveSupportState,
} from "../lib/gating";
import { useEmailDuplicateCheck } from "../lib/use-email-duplicate-check";
import { useRegistrationNumberCheck } from "../lib/use-registration-number-check";
import {
  COMPANY_NAME_MAX_LENGTH,
  BUSINESS_NUMBER_DIGITS,
  CONTACT_MAX_DIGITS,
  EMAIL_MAX_LENGTH,
  JOIN_STEP_PROGRESS,
} from "../model/constants";
import { useJoinStore } from "../model/join-store-context";
import { CategorySelect } from "./CategorySelect";
import { FileUploadField } from "./FileUploadField";
import { JoinStepFooter } from "./JoinStepFooter";
import { MailorderNumberField } from "./MailorderNumberField";

import type { ChangeEvent } from "react";

export function JoinCompanyStep() {
  const { t } = useTranslation("features/join");
  const account = useJoinStore((state) => state.account);
  const company = useJoinStore((state) => state.company);
  const patchAccount = useJoinStore((state) => state.patchAccount);
  const patchCompany = useJoinStore((state) => state.patchCompany);
  const setStage = useJoinStore((state) => state.setStage);
  const emailMessageId = useId();
  const urlMessageId = useId();
  const registrationMessageId = useId();
  const { emailError, changeEmail, blurEmail } = useEmailDuplicateCheck({
    email: account.email,
    emailStatus: account.emailStatus,
    patchAccount,
  });

  const { changeNumber, blurNumber } = useRegistrationNumberCheck({
    companyRegistrationNumber: company.companyRegistrationNumber,
    registrationStatus: company.registrationStatus,
    patchCompany,
  });

  const [isCompanyUrlInvalid, setIsCompanyUrlInvalid] = useState(false);
  const [isRegistrationTouched, setIsRegistrationTouched] = useState(false);
  const isRegistrationDuplicate = company.registrationStatus === "duplicate";
  // 입력을 시작했는데 10자리를 채우지 않고 벗어난 경우만 알림. 비어 있으면 다음 버튼 비활성만으로 충분함.
  const isRegistrationShort =
    isRegistrationTouched &&
    company.companyRegistrationNumber.length > 0 &&
    company.companyRegistrationNumber.length < BUSINESS_NUMBER_DIGITS;

  const isEmailWrong = account.emailStatus === "wrong";
  const isEmailError = Boolean(emailError) || isEmailWrong;
  const isEmailPossible = account.emailStatus === "possible";
  let emailMessage = "";
  // 빈 값 안내는 가입 정보 단계와 같은 문구(`info.empty`)를 씀.
  if (emailError === "empty") emailMessage = t("info.empty");
  else if (emailError) emailMessage = t(`company.${emailError}`);
  else if (isEmailWrong) emailMessage = t("company.emailDuplicate");
  else if (
    account.emailStatus === "possible" ||
    account.emailStatus === "needCheck"
  ) {
    emailMessage = t(`company.emailStatus.${account.emailStatus}`);
  }
  // 인증 번호가 있으면 담당자 연락처를 고정함(시안). 서버가 번호를 안 줬을 때만 직접 입력함.
  const isContactLocked =
    digitsOnly(account.phoneNumber, CONTACT_MAX_DIGITS) !== "";
  const canSubmit = canProceedFromCompany(account, company);

  function handleClickBack() {
    setStage("info");
  }

  function handleClickNext() {
    setStage("terms");
  }

  function handleChangeEmail(event: ChangeEvent<HTMLInputElement>) {
    changeEmail(event.target.value);
  }

  function handleBlurRegistration() {
    setIsRegistrationTouched(true);
    blurNumber();
  }

  function handleBlurCompanyUrl() {
    setIsCompanyUrlInvalid(!isValidCompanyUrl(company.companyUrl));
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AuthHeader
        title={t("header")}
        onClickBack={handleClickBack}
        progress={JOIN_STEP_PROGRESS.company}
      />

      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 tablet:flex-none tablet:overflow-visible">
        <div className="flex flex-col gap-5 pt-7.5 tablet:gap-6 tablet:pt-6 tablet:pb-12">
          <AuthText size="xl" weight="medium" tone="heading">
            {t("company.title")}
          </AuthText>

          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2.5">
              <AuthText size="md" isRequired>
                {t("company.name")}
              </AuthText>
              <AuthInput
                aria-label={t("company.name")}
                placeholder={t("company.name")}
                maxLength={COMPANY_NAME_MAX_LENGTH}
                value={company.companyName}
                onChange={(event) =>
                  patchCompany({ companyName: event.target.value })
                }
              />
            </div>

            <div className="flex flex-col gap-2.5">
              <AuthText size="md" isRequired>
                {t("company.contact")}
              </AuthText>
              <AuthInput
                type="tel"
                inputMode="numeric"
                aria-label={t("company.contact")}
                placeholder={t("company.noDashPlaceholder")}
                disabled={isContactLocked}
                value={company.companyContact}
                onChange={(event) =>
                  patchCompany({
                    companyContact: digitsOnly(
                      event.target.value,
                      CONTACT_MAX_DIGITS,
                    ),
                  })
                }
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-2.5">
                <AuthText size="md" isRequired>
                  {t("company.email")}
                </AuthText>
                <AuthInput
                  type="email"
                  autoComplete="email"
                  aria-label={t("company.email")}
                  aria-describedby={emailMessage ? emailMessageId : undefined}
                  placeholder={t("company.emailPlaceholder")}
                  maxLength={EMAIL_MAX_LENGTH}
                  value={account.email}
                  onChange={handleChangeEmail}
                  onBlur={blurEmail}
                  state={resolveInputState(isEmailError, isEmailPossible)}
                />
              </div>
              {emailMessage && (
                <AuthSupportText
                  id={emailMessageId}
                  role="status"
                  state={resolveSupportState(isEmailError, isEmailPossible)}
                >
                  {emailMessage}
                </AuthSupportText>
              )}
            </div>

            <FileUploadField
              label={t("company.registration")}
              isRequired
              fileName={company.companyRegistrationFileName}
              upload={uploadCompanyRegistration}
              onChangeUploaded={(fileName, fileSize) =>
                patchCompany({
                  companyRegistrationUploaded: true,
                  companyRegistrationFileName: fileName,
                  companyRegistrationFileSize: fileSize,
                })
              }
            />

            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-2.5">
                <AuthText size="md" isRequired>
                  {t("company.registrationNumber")}
                </AuthText>
                <AuthInput
                  inputMode="numeric"
                  aria-label={t("company.registrationNumber")}
                  aria-describedby={
                    isRegistrationDuplicate || isRegistrationShort
                      ? registrationMessageId
                      : undefined
                  }
                  placeholder={t("company.noDashPlaceholder")}
                  value={company.companyRegistrationNumber}
                  onChange={(event) => changeNumber(event.target.value)}
                  onBlur={handleBlurRegistration}
                  state={resolveInputState(
                    isRegistrationDuplicate || isRegistrationShort,
                    false,
                  )}
                />
              </div>
              {isRegistrationShort && (
                <AuthSupportText
                  id={registrationMessageId}
                  state="error"
                  role="alert"
                >
                  {t("company.registrationInvalid")}
                </AuthSupportText>
              )}
              {isRegistrationDuplicate && (
                <div id={registrationMessageId} className="flex flex-col gap-1">
                  <AuthSupportText role="status" state="error">
                    {t("company.registrationDuplicate")}
                  </AuthSupportText>
                  {company.registrationDuplicateIds.length > 0 && (
                    <AuthSupportText state="error">
                      {t("company.registrationDuplicateIds", {
                        ids: company.registrationDuplicateIds.join(", "),
                      })}
                    </AuthSupportText>
                  )}
                </div>
              )}
            </div>

            <FileUploadField
              label={t("company.mailorderFile")}
              fileName={company.mailorderFileName}
              upload={uploadMailorderBusiness}
              onChangeUploaded={(fileName, fileSize) =>
                patchCompany({
                  mailorderUploaded: true,
                  mailorderFileName: fileName,
                  mailorderFileSize: fileSize,
                })
              }
            />

            <MailorderNumberField
              parts={company.mailorderParts}
              onChangeParts={(mailorderParts) =>
                patchCompany({ mailorderParts })
              }
            />

            <div className="flex flex-col gap-2.5">
              <AuthText size="md">{t("company.classification")}</AuthText>
              <CategorySelect
                value={company.classification}
                onChangeCategory={(classification) =>
                  patchCompany({ classification })
                }
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-2.5">
                <AuthText size="md">{t("company.url")}</AuthText>
                <AuthInput
                  type="url"
                  aria-label={t("company.url")}
                  aria-describedby={
                    isCompanyUrlInvalid ? urlMessageId : undefined
                  }
                  placeholder="https://"
                  value={company.companyUrl}
                  state={isCompanyUrlInvalid ? "error" : "default"}
                  onChange={(event) =>
                    patchCompany({ companyUrl: event.target.value })
                  }
                  onBlur={handleBlurCompanyUrl}
                />
              </div>
              {isCompanyUrlInvalid && (
                <AuthSupportText id={urlMessageId} state="error" role="alert">
                  {t("company.urlError")}
                </AuthSupportText>
              )}
            </div>
          </div>
        </div>
      </div>

      <JoinStepFooter
        label={t("next")}
        disabled={!canSubmit}
        onClick={handleClickNext}
      />

      {import.meta.env.DEV && (
        <AuthTextButton onClick={handleClickNext}>
          {t("dev.skipStep")}
        </AuthTextButton>
      )}
    </div>
  );
}
