import { useManuscripts } from "@/entities/campaign-progress";
import { DEFAULT_PAGE_SIZE } from "@/shared/components/progress-list";

/**
 * 원고컨펌 부가서비스를 신청했는지(원고 목록 `addOnApplied`). 읽는 중이면 undefined.
 * 원고 컨펌 화면 첫 조회와 같은 조건으로 불러 캐시를 같이 씀(신청하면 그 화면이 다시 읽어 메뉴도 바뀜).
 * 읽지 못하면 메뉴를 숨기지 않게 true.
 */
export function useManuscriptAddOn(campaignIdx: number) {
  const { list, error } = useManuscripts({
    campaignIdx,
    keyword: "",
    status: null,
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
  });
  if (list) return list.isAddOnApplied;
  return error ? true : undefined;
}
