import { Download, Upload } from "lucide-react";
import { tryit } from "radash";
import { useRef, useState } from "react";
import { toast } from "sonner";

import {
  downloadDeliveryRecipients,
  downloadInvoiceForm,
  importInvoices,
} from "@/entities/campaign-progress";
import { useTranslation } from "@/shared/i18n";
import { saveFile } from "@/shared/lib";
import { Button } from "@/shared/ui/button";

import type { DownloadedFile } from "@/shared/api";

type BulkKey = "deliveryList" | "invoiceTemplate" | "invoiceUpload";

const EXCEL_ACCEPT =
  ".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel";

interface DeliveryBulkActionsProps {
  campaignIdx: number;
  isMobile: boolean;
  /** 최종 종료면 송장 업로드를 막음(내려받기는 됨). */
  isReadOnly: boolean;
  /** 업로드 뒤 목록을 다시 읽음. */
  onImported: () => void;
}

// 배송 명단·송장 양식 내려받기와 송장 일괄 업로드(B-11). 파일 이름은 서버가 준 이름, 못 읽으면 기본 이름.
export function DeliveryBulkActions({
  campaignIdx,
  isMobile,
  isReadOnly,
  onImported,
}: DeliveryBulkActionsProps) {
  const { t } = useTranslation("features/campaign-fulfillment");
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<BulkKey | null>(null);
  const label = (key: BulkKey) =>
    t(isMobile ? `delivery.bulk.${key}Short` : `delivery.bulk.${key}`);

  async function download(
    key: BulkKey,
    load: (idx: number) => Promise<DownloadedFile>,
    fallbackName: string,
  ) {
    setBusy(key);
    const [error, file] = await tryit(load)(campaignIdx);
    setBusy(null);
    if (error) {
      toast.error(t("delivery.bulk.downloadFailed"));
      return;
    }
    saveFile(file.blob, file.fileName ?? fallbackName);
  }

  async function upload(file: File) {
    setBusy("invoiceUpload");
    const [error, result] = await tryit(importInvoices)(campaignIdx, file);
    setBusy(null);
    if (error) {
      toast.error(t("delivery.bulk.uploadFailed"));
      return;
    }
    const message = t("delivery.bulk.uploadResult", {
      success: result.successCount,
      fail: result.failCount,
    });
    if (result.failCount > 0) toast.error(message);
    else toast(message);
    onImported();
  }

  return (
    <>
      <Button
        variant="outline"
        disabled={busy !== null}
        onClick={() =>
          void download(
            "deliveryList",
            downloadDeliveryRecipients,
            t("delivery.bulk.recipientsFileName"),
          )
        }
      >
        <Download />
        {label("deliveryList")}
      </Button>
      <Button
        variant="outline"
        disabled={busy !== null}
        onClick={() =>
          void download(
            "invoiceTemplate",
            downloadInvoiceForm,
            t("delivery.bulk.invoiceFormFileName"),
          )
        }
      >
        <Download />
        {label("invoiceTemplate")}
      </Button>
      <Button
        variant="outline"
        disabled={busy !== null || isReadOnly}
        onClick={() => inputRef.current?.click()}
      >
        <Upload />
        {label("invoiceUpload")}
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept={EXCEL_ACCEPT}
        className="hidden"
        aria-label={label("invoiceUpload")}
        onChange={(event) => {
          const file = event.target.files?.[0];
          // 같은 파일을 다시 고를 수 있게 비움.
          event.target.value = "";
          if (file) void upload(file);
        }}
      />
    </>
  );
}
