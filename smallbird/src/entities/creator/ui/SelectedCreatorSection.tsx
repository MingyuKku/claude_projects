import { ScrollPanel } from "@/shared/components/scroll-panel";
import { Trans, useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Avatar, AvatarImage, AvatarPlaceholder } from "@/shared/ui/avatar";
import { Checkbox } from "@/shared/ui/checkbox";
import { Table, TableBody, TableCell, TableRow } from "@/shared/ui/table";

import { useMatchingPlatforms } from "../api/use-matching";
import { CreatorChannelButton } from "./CreatorChannelButton";

import type { CreatorViewModel } from "../model/types";

interface SelectedCreatorSectionProps {
  targets: CreatorViewModel[];
  checkedKeys: ReadonlySet<string>;
  onChangeChecked: (key: string, isChecked: boolean) => void;
  /** 아래에 다른 칸을 쌓는 한 열 배치. 표는 세 줄 반까지 보이고 안에서 스크롤함. */
  isStacked?: boolean;
}

// 저장·제안할 크리에이터 표. 체크를 끈 행은 남겨 두고 보낼 대상에서만 뺌.
export function SelectedCreatorSection({
  targets,
  checkedKeys,
  onChangeChecked,
  isStacked,
}: SelectedCreatorSectionProps) {
  const { t } = useTranslation("entities/creator");
  const { platforms } = useMatchingPlatforms();

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-4">
      <h3 className="ds-text-sm-none-semibold text-foreground">
        {t("selected.title")}
      </h3>
      <ScrollPanel
        className={cn(
          "overflow-hidden rounded-lg border",
          isStacked
            ? "[&>[data-slot=scroll-area-viewport]]:max-h-41.5"
            : "flex-1",
        )}
      >
        {/* 가로로 넘치지 않으므로 첫 열을 고정하지 않음. 고정(sticky) 칸은 행 구분선을 덮어 체크박스 칸에만 선이 빠짐. */}
        <Table
          size="xs"
          aria-label={t("selected.title")}
          isFirstColumnSticky={false}
          containerClassName="overflow-visible rounded-none border-0"
        >
          <TableBody>
            {targets.map((item) => {
              const platform = platforms.find(
                (option) => option.platformIdx === item.platformIdx,
              );
              return (
                <TableRow key={item.key}>
                  <TableCell className="w-12">
                    <Checkbox
                      className="block"
                      aria-label={t("selected.row", { name: item.nickname })}
                      checked={checkedKeys.has(item.key)}
                      onCheckedChange={(state) =>
                        onChangeChecked(item.key, state === true)
                      }
                    />
                  </TableCell>
                  <TableCell className="max-w-0">
                    <div className="flex items-center ds-gap-3">
                      <Avatar size="sm">
                        <AvatarImage
                          src={item.profileImageUrl ?? undefined}
                          alt=""
                          referrerPolicy="no-referrer"
                        />
                        <AvatarPlaceholder className="border-0" />
                      </Avatar>
                      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                        <p className="-mb-1 truncate pb-1 ds-text-sm-none-medium text-foreground">
                          {item.nickname}
                        </p>
                        <p className="truncate ds-text-xs-4-normal text-muted-foreground">
                          @{item.platformId}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="w-0">
                    {platform && (
                      <CreatorChannelButton
                        platform={platform}
                        url={item.platformUrl}
                        size="xs"
                      />
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </ScrollPanel>
      <p className="flex items-center gap-1 ds-text-sm-none-medium text-foreground">
        <Trans
          t={t}
          i18nKey="selected.count"
          count={checkedKeys.size}
          components={{
            em: <span className="ds-text-sm-none-semibold text-primary" />,
          }}
        />
      </p>
    </section>
  );
}
