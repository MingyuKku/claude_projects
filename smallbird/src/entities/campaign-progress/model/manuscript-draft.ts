/** 원고 사진·영상(영상은 썸네일). 사진·영상이 순서 값 하나를 같이 씀(v2와 같음). */
export interface ManuscriptMedia {
  id: number;
  /** 표시 순서(서버 imageIndex·videoIndex). */
  index: number;
  url: string;
  fileName: string | null;
  isVideo: boolean;
  /** 영상 길이(초). 서버가 안 주면(사진 포함) null. */
  duration: number | null;
}

/**
 * 사진 또는 영상 한 종류의 바뀐 내용(`POST …/images|videos`, v2와 같은 모양).
 * 순서 값은 사진·영상을 합친 목록에서의 자리.
 */
export interface ManuscriptMediaChange {
  files: File[];
  /** files와 같은 순서로, 새 파일 각각의 자리. */
  filesIndex: number[];
  /** 지울 기존 파일 id. */
  delArr: number[];
  /** 기존 파일 자리 바꾸기(지금 자리 prevIndex → 새 자리 nextIndex). */
  orderIndex: { prevIndex: number; nextIndex: number }[];
}

/** 편집기에 여는 원고(제목·본문). 본문은 블로그면 HTML, 그 밖의 플랫폼은 글자. */
export interface ManuscriptDraft {
  title: string;
  content: string;
  media: ManuscriptMedia[];
}

/** 저장할 원고. 인스타그램·X는 제목이 없어 본문만 보냄(v2·인플루언서 앱과 같음). */
export type ManuscriptDraftInput = Pick<ManuscriptDraft, "content"> & {
  title?: string;
};
