#!/usr/bin/env node
// 스펙 확인 리스트 번호(P-·D-·V-) 참조가 실제 행을 가리키는지 검사한다.
//
// 미확정 동작은 스펙 본문·코드 주석에 확인 번호를 붙여 쓰고, 답이 오면 그 행을 지운다(AGENTS.md).
// 행을 지웠는데 번호를 단 문장·주석이 남으면 여기서 걸려, 미확정 시절의 설명이 남지 않게 한다.
//
// - 스펙: 번호만 쓰면 같은 문서의 행, `<문서> P-1`(예: `register P-28`, `campaign/status P-3`)이면 그 문서의 행.
//   확인 리스트가 없는 문서 안의 번호만 쓴 참조는 다른 체계일 수 있어 검사하지 않는다.
//   해결 표시로 남긴 `| ~~D-7~~ |` 행도 있는 행으로 본다.
// - 코드 주석: 어느 스펙인지 모호하지 않게 `스펙 <문서> P-1` 형식만 받는다. 문서 이름 없는 번호는 실패한다.
//
// 사용: node scripts/spec-refs.mjs (끊긴 참조가 있으면 목록을 출력하고 1로 끝남)

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ID = String.raw`(?:P|D|V)-G?\d+`;
const ROW = new RegExp(String.raw`^\|\s*(?:~~)?(${ID})(?:~~)?\s*\|`, "gm");
// 앞에 영문·숫자·하이픈이 붙은 것(CMP-1 같은 코드)은 번호로 보지 않는다.
const BARE = new RegExp(String.raw`(?<![A-Za-z0-9-])(${ID})(?!\d)`, "g");
const DOC_TOKEN = String.raw`([a-z][a-z0-9-]*(?:\/[a-z0-9-]+)*)`;
const CODE_EXTENSIONS = [".ts", ".tsx"];

function walk(dir, predicate, found = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, predicate, found);
    else if (predicate(path)) found.push(path);
  }
  return found;
}

function toPosix(path) {
  return path.split(sep).join("/");
}

/** 스펙마다 확인 리스트 행 번호와, 문서 이름(경로·고유한 파일명) → 스펙 경로 표를 만든다. */
function loadSpecs(rootDir) {
  const specsDir = join(rootDir, "specs");
  const files = walk(specsDir, (path) => path.endsWith(".md"));
  const specs = new Map();
  const names = new Map();
  const basenameCount = new Map();
  for (const file of files) {
    const rel = toPosix(relative(specsDir, file)).replace(/\.md$/, "");
    const text = readFileSync(file, "utf8");
    const rows = new Set([...text.matchAll(ROW)].map((match) => match[1]));
    specs.set(rel, { file, text, rows });
    names.set(rel, rel);
    const base = rel.split("/").pop();
    basenameCount.set(base, (basenameCount.get(base) ?? 0) + 1);
  }
  for (const rel of specs.keys()) {
    const base = rel.split("/").pop();
    if (basenameCount.get(base) === 1) names.set(base, rel);
  }
  return { specs, names };
}

function lineOf(text, index) {
  return text.slice(0, index).split("\n").length;
}

/** 루트의 specs·src에서 끊긴 확인 번호 참조를 찾는다. */
export function findBrokenSpecRefs(rootDir) {
  const { specs, names } = loadSpecs(rootDir);
  const broken = [];
  const named = new RegExp(
    String.raw`(?:스펙\s+)?${DOC_TOKEN}\s+(${ID})(?!\d)`,
    "g",
  );

  for (const [rel, spec] of specs) {
    const namedAt = new Set();
    for (const match of spec.text.matchAll(named)) {
      const target = names.get(match[1]);
      if (!target) continue;
      const idIndex = match.index + match[0].lastIndexOf(match[2]);
      namedAt.add(idIndex);
      if (!specs.get(target).rows.has(match[2])) {
        broken.push({
          file: toPosix(relative(rootDir, spec.file)),
          line: lineOf(spec.text, idIndex),
          ref: `${match[1]} ${match[2]}`,
          reason: `${target}에 그 행이 없음`,
        });
      }
    }
    if (spec.rows.size === 0) continue;
    for (const match of spec.text.matchAll(BARE)) {
      if (namedAt.has(match.index) || spec.rows.has(match[1])) continue;
      broken.push({
        file: toPosix(relative(rootDir, spec.file)),
        line: lineOf(spec.text, match.index),
        ref: match[1],
        reason: `${rel}에 그 행이 없음`,
      });
    }
  }

  const codeFiles = walk(
    join(rootDir, "src"),
    (path) =>
      CODE_EXTENSIONS.some((ext) => path.endsWith(ext)) &&
      !/\.test\.tsx?$/.test(path),
  );
  const codeRef = new RegExp(
    String.raw`스펙\s+${DOC_TOKEN}\s+(${ID})(?!\d)`,
    "g",
  );
  for (const file of codeFiles) {
    const lines = readFileSync(file, "utf8").split("\n");
    lines.forEach((text, index) => {
      const commentAt = text.search(/\/\/|\/\*|^\s*\*/);
      if (commentAt === -1) return;
      const comment = text.slice(commentAt);
      const namedAt = new Set();
      for (const match of comment.matchAll(codeRef)) {
        namedAt.add(match.index + match[0].lastIndexOf(match[2]));
        const target = names.get(match[1]);
        const ok = target && specs.get(target).rows.has(match[2]);
        if (!ok) {
          broken.push({
            file: toPosix(relative(rootDir, file)),
            line: index + 1,
            ref: `스펙 ${match[1]} ${match[2]}`,
            reason: target
              ? `${target}에 그 행이 없음`
              : "그런 스펙 문서가 없음",
          });
        }
      }
      for (const match of comment.matchAll(BARE)) {
        if (namedAt.has(match.index)) continue;
        broken.push({
          file: toPosix(relative(rootDir, file)),
          line: index + 1,
          ref: match[1],
          reason: "코드 주석은 `스펙 <문서> P-1` 형식으로 문서를 밝혀야 함",
        });
      }
    });
  }
  return broken;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const broken = findBrokenSpecRefs(root);
  for (const { file, line, ref, reason } of broken) {
    console.log(`${file}:${line} ${ref} — ${reason}`);
  }
  process.exit(broken.length > 0 ? 1 : 0);
}
