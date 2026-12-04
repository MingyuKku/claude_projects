import { AuthSupportText } from "@/shared/components/auth";
import { ResponsiveSelect } from "@/shared/components/responsive-select";
import { useTranslation } from "@/shared/i18n";

import { useCategoryList } from "../api/use-category-list";

interface CategorySelectProps {
  value: string | null;
  onChangeCategory: (categoryId: string) => void;
}

export function CategorySelect({
  value,
  onChangeCategory,
}: CategorySelectProps) {
  const { t } = useTranslation("features/join");
  const { categories, isError } = useCategoryList();

  const options = categories.map((category) => ({
    value: String(category.id),
    label: category.name,
  }));

  return (
    <div className="flex flex-col gap-2">
      <ResponsiveSelect
        label={t("company.classification")}
        placeholder={t("company.categoryPlaceholder")}
        options={options}
        value={value}
        onChangeValue={onChangeCategory}
        // 옆 인증 입력창과 높이·모서리를 맞춤
        className="h-11 rounded-lg"
      />
      {/* 분류가 필수라 목록을 못 받으면 가입이 막힘. 이유를 알려 줌. */}
      {isError && (
        <AuthSupportText state="error" role="alert">
          {t("company.categoryLoadError")}
        </AuthSupportText>
      )}
    </div>
  );
}
