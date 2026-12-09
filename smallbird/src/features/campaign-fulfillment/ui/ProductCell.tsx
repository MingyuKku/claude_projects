import { FullTextHint } from "@/shared/components/full-text-hint";

/** 협찬 제품명 아래 옵션(없으면 이름만). */
export function ProductCell({
  name,
  option,
}: {
  name: string;
  option: string | null;
}) {
  return (
    <div className="flex min-w-0 flex-col items-end gap-0.5 desktop:items-start">
      {/* 행간이 글자 크기와 같아 말줄임이 g·y 아래 획을 자르므로 위아래 여유를 둠 */}
      <FullTextHint
        text={name}
        overflow="ellipsis"
        className="w-auto max-w-full ds-text-sm-none-medium tablet:text-slate-800"
        textClassName="-my-0.5 py-0.5"
      />
      {option && (
        <FullTextHint
          text={option}
          overflow="ellipsis"
          className="w-auto max-w-full ds-text-xs-4-normal text-muted-foreground"
        />
      )}
    </div>
  );
}
