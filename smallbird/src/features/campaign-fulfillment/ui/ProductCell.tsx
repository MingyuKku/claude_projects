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
      <span className="truncate">{name}</span>
      {option && (
        <span className="truncate ds-text-xs-4-normal text-muted-foreground">
          {option}
        </span>
      )}
    </div>
  );
}
