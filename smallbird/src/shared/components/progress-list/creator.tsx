import { FullTextHint } from "@/shared/components/full-text-hint";
import { Avatar, AvatarImage, AvatarPlaceholder } from "@/shared/ui/avatar";

/** 목록 행의 크리에이터(진행 단계 응답 공통 모양). */
export interface ProgressCreator {
  handle: string;
  nickname: string | null;
  profileImageUrl: string | null;
}

/** 크리에이터 이름: 닉네임이 없으면 핸들(크롤링 데이터가 끊긴 경우 서버가 null). */
export function getCreatorName(creator: ProgressCreator) {
  return creator.nickname ?? `@${creator.handle}`;
}

export function CreatorAvatar({
  creator,
  size,
}: {
  creator: ProgressCreator;
  size: "sm" | "md" | "2xl";
}) {
  return (
    <Avatar size={size}>
      <AvatarImage src={creator.profileImageUrl ?? undefined} alt="" />
      <AvatarPlaceholder />
    </Avatar>
  );
}

/** 표의 프로필 칸(아바타 + 이름 + 핸들). */
export function CreatorCell({ creator }: { creator: ProgressCreator }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <CreatorAvatar creator={creator} size="sm" />
      <div className="flex min-w-0 flex-col gap-1">
        <FullTextHint
          text={getCreatorName(creator)}
          overflow="ellipsis"
          className="ds-text-sm-none-medium"
        />
        <FullTextHint
          text={`@${creator.handle}`}
          overflow="ellipsis"
          className="ds-text-xs-4-normal text-muted-foreground"
        />
      </div>
    </div>
  );
}
