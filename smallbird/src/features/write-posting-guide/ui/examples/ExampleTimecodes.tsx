import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";

import type { PostingGuideExample } from "@/entities/campaign-progress";
import type { FocusEvent } from "react";

interface Range {
  start: string;
  end: string;
}

type Timecode = PostingGuideExample["timecodes"][number];

interface ExampleTimecodesProps {
  timecodes: Timecode[];
  disabled?: boolean;
  /** 저장했으면 true. */
  onSave: (range: Range, timecodeIdx?: number) => Promise<boolean>;
  onRemove: (timecodeIdx: number) => void;
}

// 영상 예시의 타임코드(유튜브·틱톡·릴스 캠페인). 맨 위 줄에 새 구간을 넣고 +로 추가, 아래 줄은 고친 뒤 줄을 벗어나면 저장.
export function ExampleTimecodes({
  timecodes,
  disabled,
  onSave,
  onRemove,
}: ExampleTimecodesProps) {
  const { t } = useTranslation("features/write-posting-guide");
  return (
    <div className="flex flex-col gap-2">
      <p className="ds-text-sm-5-medium">{t("examples.timecode.label")}</p>
      <TimecodeRow
        // 추가한 뒤 입력칸을 비우려고 개수로 다시 그림.
        key={`new-${timecodes.length}`}
        disabled={disabled}
        onSubmit={(range) => onSave(range)}
      />
      {timecodes.map((timecode) => (
        <TimecodeRow
          key={`${timecode.idx}-${timecode.start}-${timecode.end}`}
          initial={timecode}
          disabled={disabled}
          onSubmit={(range) => onSave(range, timecode.idx)}
          onRemove={() => onRemove(timecode.idx)}
        />
      ))}
    </div>
  );
}

/** "HH:MM:SS"·"MM:SS" → [분, 초](시간은 분에 더함). */
function split(value: string | undefined): [string, string] {
  if (!value) return ["", ""];
  const parts = value.split(":").map(Number);
  const seconds = parts.pop() ?? 0;
  const minutes = parts.reduce((sum, part) => sum * 60 + part, 0);
  return [pad(minutes), pad(seconds)];
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function toSeconds([minutes, seconds]: [string, string]) {
  return Number(minutes || 0) * 60 + Number(seconds || 0);
}

function format(value: [string, string]) {
  return `${pad(Number(value[0] || 0))}:${pad(Number(value[1] || 0))}`;
}

interface TimecodeRowProps {
  initial?: Timecode;
  disabled?: boolean;
  onSubmit: (range: Range) => Promise<boolean>;
  onRemove?: () => void;
}

function TimecodeRow({
  initial,
  disabled,
  onSubmit,
  onRemove,
}: TimecodeRowProps) {
  const { t } = useTranslation("features/write-posting-guide");
  const [start, setStart] = useState(() => split(initial?.start));
  const [end, setEnd] = useState(() => split(initial?.end));
  const [isInvalid, setIsInvalid] = useState(false);

  function submit() {
    if (toSeconds(end) <= toSeconds(start)) {
      setIsInvalid(true);
      return;
    }
    setIsInvalid(false);
    const range = { start: format(start), end: format(end) };
    if (
      initial &&
      range.start === format(split(initial.start)) &&
      range.end === format(split(initial.end))
    )
      return;
    void onSubmit(range).then((isSaved) => {
      // 고친 구간 저장이 실패하면 서버 값으로 되돌림.
      if (isSaved || !initial) return;
      setStart(split(initial.start));
      setEnd(split(initial.end));
    });
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    // 줄 안에서 칸을 옮길 때는 저장하지 않음.
    if (!initial || event.currentTarget.contains(event.relatedTarget)) return;
    submit();
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-start gap-2">
        <div
          onBlur={handleBlur}
          className="flex flex-1 items-end gap-2 rounded-lg border border-border p-3"
        >
          <TimeInput
            label={t("examples.timecode.start")}
            value={start}
            onChange={setStart}
            disabled={disabled}
          />
          <span className="flex h-10 items-center ds-text-sm-5-medium">~</span>
          <TimeInput
            label={t("examples.timecode.end")}
            value={end}
            onChange={setEnd}
            disabled={disabled}
          />
        </div>
        {onRemove ? (
          <Button
            variant="outline-foreground"
            size="icon-sm"
            aria-label={t("examples.timecode.remove")}
            disabled={disabled}
            onClick={onRemove}
          >
            <Trash2 />
          </Button>
        ) : (
          <Button
            variant="outline"
            size="icon-sm"
            aria-label={t("examples.timecode.add")}
            disabled={disabled}
            onClick={submit}
          >
            <Plus />
          </Button>
        )}
      </div>
      {isInvalid && (
        <p role="alert" className="ds-text-xs-4-normal text-destructive">
          {t("examples.timecode.invalid")}
        </p>
      )}
    </div>
  );
}

interface TimeInputProps {
  label: string;
  value: [string, string];
  onChange: (value: [string, string]) => void;
  disabled?: boolean;
}

function TimeInput({ label, value, onChange, disabled }: TimeInputProps) {
  const { t } = useTranslation("features/write-posting-guide");
  const field = (index: 0 | 1, name: string) => (
    <Input
      inputMode="numeric"
      maxLength={2}
      placeholder="00"
      aria-label={`${label} ${name}`}
      disabled={disabled}
      className="min-w-0 flex-1 text-center"
      value={value[index]}
      onChange={(event) => {
        const digits = event.target.value.replace(/\D/g, "");
        const next: [string, string] = [...value];
        // 초는 59까지.
        next[index] = index === 1 && Number(digits) > 59 ? "59" : digits;
        onChange(next);
      }}
    />
  );
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-2">
      <span className="ds-text-sm-5-medium">{label}</span>
      <div className="flex items-center gap-1">
        {field(0, t("examples.timecode.minute"))}
        <span className="ds-text-sm-5-medium">:</span>
        {field(1, t("examples.timecode.second"))}
      </div>
    </div>
  );
}
