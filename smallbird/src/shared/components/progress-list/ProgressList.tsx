import { SquareMenu } from "lucide-react";

import { ProfileTableCard } from "@/shared/components/cards";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { ScrollArea, ScrollBar } from "@/shared/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { toggleVariants } from "@/shared/ui/toggle";

import { CreatorAvatar, CreatorCell, getCreatorName } from "./Creator";

import type { ProgressCreator } from "./Creator";
import type { ReactNode } from "react";

// PC 표 머리글 높이. 스크롤바가 머리글 아래에서 시작하게 함.
const TABLE_HEADER_HEIGHT = 48;

export interface ProgressListColumn<T> {
  id: string;
  header: string;
  /** PC 칸 폭(시안). */
  className?: string;
  isCentered?: boolean;
  render: (row: T) => ReactNode;
}

interface ProgressListProps<T extends ProgressCreator> {
  rows: T[];
  getKey: (row: T) => number;
  columns: ProgressListColumn<T>[];
  /** 마지막 칸 이름(예: "배송 조회"·"원고 확인"). */
  detailHeader: string;
  isDesktop: boolean;
  label: string;
  onOpenDetail: (row: T) => void;
  /** PC 프로필·상세 칸 폭(시안마다 다름). 기본 272·84. */
  profileClassName?: string;
  detailClassName?: string;
  /** PC 표에서 줄 대신 본문 전체에 보일 내용(예: 부가서비스 미신청 안내). */
  emptyContent?: ReactNode;
  /** 상세 칸 내용(기본은 상세 열기 버튼). TAB·MO 카드에서는 머리 오른쪽 버튼 자리. */
  renderDetail?: (row: T, isDesktop: boolean) => ReactNode;
  /** TAB·MO 카드에서 프로필 줄 아래에 놓는 버튼 줄(있으면 머리 오른쪽 버튼은 renderDetail이 비울 수 있음). */
  renderCardFooter?: (row: T) => ReactNode;
  /** PC에서 상세 칸 뒤에 붙는 칸(예: 완료 승인). 카드에는 없음. */
  trailingColumns?: ProgressListColumn<T>[];
  /** PC 표를 부모가 준 높이 안에서 스크롤하고 머리글을 고정함. 부모는 높이가 정해진 세로 flex여야 함. */
  isTableScrollable?: boolean;
  /** 목록 바로 아래(PC는 스크롤 영역 안)에 놓는 이어 읽기 표식·로딩 표시. */
  listFooter?: ReactNode;
}

// PC 표 / TAB·MO 카드(한 열). 프로필 칸과 상세 버튼은 공통이고 가운데 칸은 화면마다 다름.
export function ProgressList<T extends ProgressCreator>({
  rows,
  getKey,
  columns,
  detailHeader,
  isDesktop,
  label,
  onOpenDetail,
  profileClassName = "w-68",
  detailClassName = "w-21",
  emptyContent,
  renderDetail,
  renderCardFooter,
  trailingColumns = [],
  isTableScrollable = false,
  listFooter,
}: ProgressListProps<T>) {
  const { t } = useTranslation();

  const defaultDetailButton = (row: T) => (
    // 시안은 Toggle(outline sm)이지만 상세를 여는 버튼이라 모양만 빌려 일반 버튼으로 그림(aria-pressed 없음).
    <button
      type="button"
      className={toggleVariants({ variant: "outline", size: "sm" })}
      aria-label={t("progressList.detail", { name: getCreatorName(row) })}
      onClick={() => onOpenDetail(row)}
    >
      <SquareMenu />
    </button>
  );
  const detailButton = (row: T) =>
    renderDetail ? renderDetail(row, isDesktop) : defaultDetailButton(row);

  if (isDesktop) {
    const table = (
      <Table
        headerTone="gray"
        size="xs"
        className="[&_th]:h-12 [&_th]:py-0!"
        containerClassName={
          isTableScrollable
            ? "overflow-visible rounded-none border-0"
            : undefined
        }
        aria-label={label}
      >
        <TableHeader
          className={
            // sticky 머리글은 border-collapse에서 테두리가 따라오지 않아 그림자로 아래 선을 그림.
            isTableScrollable
              ? "sticky top-0 z-10 [&_th]:shadow-[inset_0_-1px_0_var(--color-border)] [&_tr]:border-b-0"
              : undefined
          }
        >
          <TableRow>
            <TableHead className={profileClassName}>
              {t("progressList.profile")}
            </TableHead>
            {columns.map((column) => (
              <TableHead
                key={column.id}
                className={cn(
                  column.className,
                  column.isCentered && "text-center",
                )}
              >
                {column.header}
              </TableHead>
            ))}
            <TableHead className={cn(detailClassName, "text-center")}>
              {detailHeader}
            </TableHead>
            {trailingColumns.map((column) => (
              <TableHead
                key={column.id}
                className={cn(
                  column.className,
                  column.isCentered && "text-center",
                )}
              >
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {emptyContent && (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={columns.length + 2 + trailingColumns.length}
                className="p-0"
              >
                {emptyContent}
              </TableCell>
            </TableRow>
          )}
          {rows.map((row) => (
            <TableRow key={getKey(row)}>
              <TableCell>
                <CreatorCell creator={row} />
              </TableCell>
              {columns.map((column) => (
                <TableCell
                  key={column.id}
                  className={cn(column.isCentered && "text-center")}
                >
                  {column.render(row)}
                </TableCell>
              ))}
              <TableCell className="text-center">{detailButton(row)}</TableCell>
              {trailingColumns.map((column) => (
                <TableCell
                  key={column.id}
                  className={cn(column.isCentered && "text-center")}
                >
                  {column.render(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    );

    if (!isTableScrollable) {
      return (
        <>
          {table}
          {listFooter}
        </>
      );
    }
    return (
      <ScrollArea
        type="auto"
        className="min-h-0 rounded-lg border border-border"
        scrollBarStyle={{ top: TABLE_HEADER_HEIGHT }}
      >
        {table}
        {listFooter}
        <ScrollBar orientation="horizontal" className="z-20" />
      </ScrollArea>
    );
  }

  const cards = (
    <ul aria-label={label} className="flex flex-col gap-4">
      {rows.map((row) => (
        <li key={getKey(row)}>
          <ProfileTableCard
            avatar={<CreatorAvatar creator={row} size="md" />}
            name={getCreatorName(row)}
            description={`@${row.handle}`}
            actions={detailButton(row)}
            footer={renderCardFooter?.(row)}
            rows={columns.map((column) => ({
              id: column.id,
              label: column.header,
              value: column.render(row),
            }))}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <>
      {cards}
      {listFooter}
    </>
  );
}
