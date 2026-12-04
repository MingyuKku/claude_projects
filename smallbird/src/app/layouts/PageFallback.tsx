import { useTranslation } from "@/shared/i18n";
import { Spinner } from "@/shared/ui/spinner";

// 첫 진입 시 lazy 라우트가 로드되는 동안 보여준다.
// 빠르게 끝나는 로드에서 깜빡이지 않도록 스피너는 250ms 뒤에 나타남(그 전에는 빈 화면).
export function PageFallback() {
  const { t } = useTranslation();

  return (
    <div role="status" className="flex h-dvh items-center justify-center">
      <span className="sr-only">{t("status.loading")}</span>
      {/* 페이드인을 Spinner에 걸면 tailwind-merge가 animate-spin을 지우므로 감싸는 요소에 검 */}
      <span className="animate-in delay-250 duration-200 fill-mode-backwards fade-in">
        <Spinner
          aria-hidden
          strokeWidth={1.5}
          className="size-8 text-primary"
        />
      </span>
    </div>
  );
}
