import { useTranslation } from "@/shared/i18n";
import { Tabs, TabsList, TabsTrigger } from "@/shared/ui/tabs";

type MatchingTab = "status" | "list";

interface MatchingTabsProps {
  value: MatchingTab;
  onChange: (tab: MatchingTab) => void;
}

/** TAB·MO "제안 현황 / 크리에이터 리스트" 선 탭(글자 폭만큼, 왼쪽 정렬). */
export function MatchingTabs({ value, onChange }: MatchingTabsProps) {
  const { t } = useTranslation("features/campaign-matching");
  return (
    <Tabs
      value={value}
      onValueChange={(next) => onChange(next === "list" ? "list" : "status")}
    >
      <TabsList variant="line" className="w-full justify-start">
        <TabsTrigger value="status" className="flex-none">
          {t("tab.status")}
        </TabsTrigger>
        <TabsTrigger value="list" className="flex-none">
          {t("tab.list")}
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
