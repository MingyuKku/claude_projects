/** 내려받을 수 있는 원고 파일 한 건(원본 또는 직권 수정본의 PDF 또는 Word). */
export interface ManuscriptFile {
  /** 서버 버전 코드(ORIGINAL·CLIENT_EDIT). 다운로드 요청에 그대로 씀. */
  version: string;
  /** 서버 형식 코드(PDF·WORD). 다운로드 요청에 그대로 씀. */
  format: string;
  fileName: string | null;
  fileSize: number | null;
  registeredAt: string | null;
}
