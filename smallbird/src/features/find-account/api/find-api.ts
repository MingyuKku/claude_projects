import { memberApi } from "@/shared/api";
import { SERVICE_INDEX } from "@/shared/config";

import { findResponseSchema } from "../model/schemas";

// 이메일과 휴대폰(카카오톡) 모두 회원 백엔드(`/find/*`)가 받음. 경로가 `sms`인 건 서버 이름이고,
// 광고주는 알림톡으로 전환 예정임. 서버가 `serviceIdx`를 문자열로 보내 달라고 함.
async function postMember(path: string, body: Record<string, unknown>) {
  const response = await memberApi.post<unknown>(path, {
    ...body,
    serviceIdx: String(SERVICE_INDEX),
  });
  return findResponseSchema.parse(response);
}

export function idEmailSend(name: string, email: string) {
  return postMember("/find/id/email", { name, email });
}

export function idEmailVerify(name: string, email: string, authNumber: string) {
  return postMember("/find/id/email/auth", { name, email, authNumber });
}

export function pwEmailSend(id: string, name: string, email: string) {
  return postMember("/find/pw/email", { id, name, email });
}

export function idSmsSend(name: string, phoneNumber: string) {
  return postMember("/find/id/sms", { name, phoneNumber });
}

export function idSmsVerify(
  name: string,
  phoneNumber: string,
  authNumber: string,
) {
  return postMember("/find/id/sms/auth", { name, phoneNumber, authNumber });
}

export function pwSmsSend(id: string, name: string, phoneNumber: string) {
  return postMember("/find/pw/sms", { id, name, phoneNumber });
}

export function pwSmsVerify(
  id: string,
  name: string,
  phoneNumber: string,
  authNumber: string,
) {
  return postMember("/find/pw/sms/auth", {
    id,
    name,
    phoneNumber,
    authNumber,
  });
}
