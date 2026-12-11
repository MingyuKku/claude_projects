// 스펙 확인 번호 참조 검사. 작은 가짜 레포로 규칙을 고정하고, 실제 레포에 끊긴 참조가 없는지 본다.
//   node --test scripts/spec-refs.test.mjs   (pnpm test:scripts)
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { findBrokenSpecRefs } from "./spec-refs.mjs";

function makeRepo(files) {
  const root = mkdtempSync(join(tmpdir(), "spec-refs-"));
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
  mkdirSync(join(root, "src"), { recursive: true });
  return root;
}

function refs(files) {
  const root = makeRepo(files);
  try {
    return findBrokenSpecRefs(root).map(({ file, ref }) => `${file} ${ref}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const REGISTER = "| P-1 | 질문 | 답 전 |\n| ~~D-2~~ | 해결 |\n";
const STATUS = "| P-3 | 질문 | 답 전 |\n";

test("스펙 안에서 번호만 쓴 참조는 같은 문서의 행을 본다", () => {
  assert.deepEqual(
    refs({ "specs/a/register.md": `${REGISTER}본문(P-1) 본문(D-2) 본문(P-9)` }),
    ["specs/a/register.md P-9"],
  );
});

test("문서 이름을 붙인 참조는 그 문서의 행을 본다", () => {
  assert.deepEqual(
    refs({
      "specs/a/register.md": REGISTER,
      "specs/a/status.md": `${STATUS}(register P-1) (a/register P-1) (register P-3)`,
    }),
    ["specs/a/status.md register P-3"],
  );
});

test("확인 리스트가 없는 문서의 번호만 쓴 참조는 검사하지 않는다", () => {
  assert.deepEqual(
    refs({ "specs/a/progress.md": "B-1과 P-11은 다른 체계" }),
    [],
  );
});

test("코드 주석은 문서 이름이 있어야 하고, 그 행이 있어야 한다", () => {
  assert.deepEqual(
    refs({
      "specs/a/register.md": REGISTER,
      "specs/a/status.md": STATUS,
      "src/x.ts": [
        "// 덮어쓰기 알럿(스펙 register P-1 답 전 처리)",
        "/** 문서 이름 없음(P-1) */",
        " * 지워진 행(스펙 status P-4)",
        "const code = 'CMP-1'; // 캠페인 코드 예시 CMP-2",
        "const label = 'P-1'; // 주석 아님",
      ].join("\n"),
      "src/x.test.ts": "// 테스트는 보지 않음(P-1)",
    }),
    ["src/x.ts P-1", "src/x.ts 스펙 status P-4"],
  );
});

test("이 레포의 스펙·코드 주석에 끊긴 확인 번호 참조가 없다", () => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const broken = findBrokenSpecRefs(root).map(
    ({ file, line, ref, reason }) => `${file}:${line} ${ref} — ${reason}`,
  );
  assert.deepEqual(broken, []);
});
