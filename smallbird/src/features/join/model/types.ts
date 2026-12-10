import { z } from "zod";

import type { CheckStatus } from "@/entities/account";

export const snsTokenDataSchema = z.object({
  platform: z.string(),
  email: z.string().optional(),
  /** V3 로그인이 준 서버 서명 신원(10분). 가입이 끝나면 이것으로 SNS를 연결함. */
  snsLinkToken: z.string(),
});

/** Identity handed over when a visitor arrives from SNS and creates a new account. */
export type SnsTokenData = z.infer<typeof snsTokenDataSchema>;

export interface AccountFields {
  id: string;
  password: string;
  passwordAgain: string;
  name: string;
  phoneNumber: string;
  /** Filled once KMC verification finishes. null means not verified yet. */
  certIdx: number | null;
  email: string;
  /** `denied`는 금지어라서 서버에 묻지 않고 막은 아이디. */
  idStatus: CheckStatus | "denied";
  emailStatus: CheckStatus;
  /** 서버가 가입 요청에서 비밀번호를 거절한 직후 true. 비밀번호를 고치면 false로 돌아옴. */
  isPasswordRejected: boolean;
}

/**
 * 사업자등록번호 중복확인 결과. `idle`은 확인 전이거나 요청 중, `failed`는 확인하지 못한 것으로
 * 막지 않고 서버(`/join/1`)가 최종 판정함.
 */
export type RegistrationCheckStatus =
  "idle" | "possible" | "duplicate" | "failed";

export interface CompanyFields {
  companyName: string;
  companyContact: string;
  companyRegistrationNumber: string;
  registrationStatus: RegistrationCheckStatus;
  /** 중복일 때 기존 아이디(서버가 앞 4자리만 보이게 가림). */
  registrationDuplicateIds: string[];
  /** Mail-order business report number split in three inputs: year, region, serial. */
  mailorderParts: [string, string, string];
  classification: string | null;
  companyUrl: string;
  companyRegistrationUploaded: boolean;
  mailorderUploaded: boolean;
  companyRegistrationFileName: string;
  companyRegistrationFileSize: string;
  mailorderFileName: string;
  mailorderFileSize: string;
}

export interface TermsFields {
  service: boolean;
  privacy: boolean;
  /** 선택 동의. 가입 요청의 `marketingAgreed`로 보냄. */
  marketing: boolean;
}

export type JoinStage = "info" | "company" | "terms";

export interface JoinPayload {
  id: string;
  pw: string;
  certIdx: number;
  email: string;
  termsAgreed: boolean;
  personalInformationCollectionAgreed: boolean;
  marketingAgreed: boolean;
  companyName: string;
  contact: string;
  companyRegistrationNumber: string;
  mailorderBusinessNumber: string | null;
  classification: number | null;
  companyUrl: string | null;
}
