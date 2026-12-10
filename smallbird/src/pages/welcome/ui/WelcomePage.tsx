import { useNavigate } from "react-router";

import bigbirdLogo from "@/shared/assets/img/auth/bigbird-logo.svg";
import chevronRightWhite from "@/shared/assets/img/system/chevron-right-white.svg";
import { AuthButton, AuthHeading, AuthText } from "@/shared/components/auth";
import { ROUTES } from "@/shared/config";
import { Trans, useTranslation } from "@/shared/i18n";

/** 가입의 마지막 화면. 승인 대기 중이라는 안내만 함. */
export function WelcomePage() {
  const { t } = useTranslation("pages/welcome");
  const { t: tCommon } = useTranslation();
  const navigate = useNavigate();

  function handleClickBrowse() {
    navigate(ROUTES.home);
  }

  function handleClickLogin() {
    navigate(ROUTES.login);
  }

  return (
    <main className="flex min-h-dvh flex-col items-center bg-background">
      <title>{t("title")}</title>
      <div className="flex w-80 flex-1 flex-col items-center tablet:w-96 tablet:justify-center tablet:gap-12">
        <div className="flex w-full flex-1 flex-col items-center justify-center gap-12 pt-17 tablet:flex-none tablet:pt-0">
          <img src={bigbirdLogo} alt={t("logoAlt")} className="h-auto w-44.5" />

          <div className="flex flex-col items-center gap-5 p-10 text-center">
            <AuthHeading type="headline-3" as="h1" tone="heading">
              {t("heading")}
            </AuthHeading>
            <AuthText size="md">
              <Trans t={t} i18nKey="message" components={{ br: <br /> }} />
            </AuthText>
          </div>
        </div>

        <div className="mb-5 flex w-full flex-col gap-3 tablet:mb-0">
          <div className="h-12 w-full">
            <AuthButton
              color="primary"
              className="gap-2"
              onClick={handleClickBrowse}
            >
              <AuthText as="span" size="md" tone="inherit">
                {t("browse")}
              </AuthText>
              <img src={chevronRightWhite} alt="" className="size-4" />
            </AuthButton>
          </div>
          <div className="h-12 w-full">
            <AuthButton color="light" onClick={handleClickLogin}>
              <AuthText as="span" size="md" tone="inherit">
                {tCommon("action.login")}
              </AuthText>
            </AuthButton>
          </div>
        </div>
      </div>
    </main>
  );
}
