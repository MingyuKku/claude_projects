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
      <span className="-my-0.5 max-w-full truncate py-0.5 ds-text-sm-none-medium tablet:text-slate-800">
        {name}
      </span>
      {option && (
        <span className="max-w-full truncate ds-text-xs-4-normal text-muted-foreground">
          {option}
        </span>
      )}
    </div>
  );
}
