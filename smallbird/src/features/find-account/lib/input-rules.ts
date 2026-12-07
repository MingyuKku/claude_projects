// 기존 가입자 아이디가 지금의 가입 규칙에 맞지 않을 수 있어 공백만 막고 나머지는 서버가 판정함.
export function stripWhitespace(value: string): string {
  return value.replace(/\s/g, "");
}
