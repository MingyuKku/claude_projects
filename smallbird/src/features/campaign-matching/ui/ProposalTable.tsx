import { FullTextHint } from "@/shared/components/full-text-hint";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Checkbox } from "@/shared/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";

import { getProposalName, hasActiveDeadline } from "../lib/selection";
import { useProposalFormat } from "../lib/use-proposal-format";
import {
  ProposalAvatar,
  ProposalDetailToggle,
  ProposalPayButton,
  ProposalPlatform,
} from "./ProposalRowParts";
import { ProposalStatusBadge } from "./ProposalStatusBadge";

import type { ProposalSelection } from "../lib/use-proposal-selection";
import type { ProposalRowActions } from "./ProposalRowParts";
import type { CampaignProposal } from "@/entities/campaign-progress";
import type { ReactNode } from "react";

interface ProposalTableProps extends ProposalRowActions {
  proposals: CampaignProposal[];
  selection: ProposalSelection;
  now: number;
  emptyContent?: ReactNode;
}

const COLUMN_COUNT = 9;

/** 줄 클릭 중 안쪽 컨트롤(버튼·링크·체크박스)을 누른 경우. */
function isInsideControl(target: EventTarget) {
  return (
    target instanceof Element &&
    target.closest("button, a, input, [role='checkbox']") !== null
  );
}

// PC 표. 고정 폭 열 외에는 프로필 열이 남는 폭을 차지함.
export function ProposalTable({
  proposals,
  selection,
  now,
  emptyContent,
  ...actions
}: ProposalTableProps) {
  const { t } = useTranslation("features/campaign-matching");
  const { formatWon, formatDateTime, formatRemaining } = useProposalFormat(now);

  return (
    <Table
      headerTone="gray"
      size="xs"
      // 시안 머리글 행 높이 48(체크박스 머리글의 공통 여백보다 낮음).
      className="[&_th]:h-12 [&_th]:py-0!"
      aria-label={t("list.label")}
    >
      <TableHeader>
        <TableRow>
          <TableHead className="w-12">
            <Checkbox
              aria-label={t("action.selectAll")}
              checked={selection.allState}
              disabled={actions.isReadOnly || selection.selectableCount === 0}
              onCheckedChange={(state) => selection.toggleAll(state === true)}
            />
          </TableHead>
          <TableHead>{t("column.profile")}</TableHead>
          <TableHead className="w-25 text-center">
            {t("column.platform")}
          </TableHead>
          <TableHead className="w-30">{t("column.amount")}</TableHead>
          <TableHead className="w-24.75">{t("column.status")}</TableHead>
          <TableHead className="w-45">{t("column.respondedAt")}</TableHead>
          <TableHead className="w-35">{t("column.remaining")}</TableHead>
          <TableHead className="w-21 text-center">
            {t("column.detail")}
          </TableHead>
          <TableHead className="w-24">
            <span className="sr-only">{t("column.pay")}</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {emptyContent ? (
          <TableRow className="[--table-row-hover:transparent]">
            <TableCell
              colSpan={COLUMN_COUNT}
              className="h-auto p-0 whitespace-normal"
            >
              {emptyContent}
            </TableCell>
          </TableRow>
        ) : (
          proposals.map((proposal) => {
            const name = getProposalName(proposal);
            const isSelectable = selection.isSelectable(proposal);
            const canToggle = !actions.isReadOnly && isSelectable;
            return (
              <TableRow
                key={proposal.proposalIdx}
                data-state={
                  selection.isSelected(proposal) ? "selected" : undefined
                }
                // 줄 어디를 눌러도 선택(결제 대기만). 안쪽 버튼·체크박스는 제 동작만 함. 키보드는 체크박스로.
                className={cn(canToggle && "cursor-pointer")}
                onClick={(event) => {
                  if (!canToggle || isInsideControl(event.target)) return;
                  selection.toggle(proposal, !selection.isSelected(proposal));
                }}
              >
                <TableCell>
                  <Checkbox
                    aria-label={t("action.selectRow", { name })}
                    checked={selection.isSelected(proposal)}
                    disabled={actions.isReadOnly || !isSelectable}
                    onCheckedChange={(state) =>
                      selection.toggle(proposal, state === true)
                    }
                  />
                </TableCell>
                <TableCell>
                  <div className="flex min-w-0 items-center gap-3">
                    <ProposalAvatar proposal={proposal} size="sm" />
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <FullTextHint
                        text={name}
                        overflow="ellipsis"
                        isHoverOnly
                        className="ds-text-sm-none-medium text-foreground"
                        textClassName="-mb-1 pb-1"
                      />
                      <FullTextHint
                        text={`@${proposal.handle}`}
                        overflow="ellipsis"
                        isHoverOnly
                        className="ds-text-xs-4-normal text-muted-foreground"
                      />
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex justify-center">
                    <ProposalPlatform proposal={proposal} />
                  </div>
                </TableCell>
                <TableCell>{formatWon(proposal.amount)}</TableCell>
                <TableCell>
                  <ProposalStatusBadge proposal={proposal} />
                </TableCell>
                <TableCell>{formatDateTime(proposal.lastMessageAt)}</TableCell>
                <TableCell className="font-semibold">
                  {hasActiveDeadline(proposal)
                    ? formatRemaining(proposal.responseDeadline)
                    : "-"}
                </TableCell>
                <TableCell>
                  <div className="flex justify-center">
                    <ProposalDetailToggle
                      proposal={proposal}
                      onOpenDetail={actions.onOpenDetail}
                    />
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex justify-center">
                    <ProposalPayButton
                      proposal={proposal}
                      onPay={actions.onPay}
                      isReadOnly={actions.isReadOnly}
                    />
                  </div>
                </TableCell>
              </TableRow>
            );
          })
        )}
      </TableBody>
    </Table>
  );
}
