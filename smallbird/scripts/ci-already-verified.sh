#!/bin/sh
# test·e2e·build job이 결과가 같을 검사를 다시 돌리지 않도록 건너뛸지 판단한다.
# 건너뛰어도 되면 이유를 출력하고 0, 아니면 1 을 반환한다. 판단할 수 없으면(커밋을 못 찾음 등) 항상 1 이다.
#   - MR: 문서·AI 규칙만 바뀌었으면 앱 코드·번들이 그대로라 건너뛴다.
#   - stage: GitLab 이 만든 MR 머지 커밋이고 머지 결과가 MR 에서 통과한 소스 커밋과 같은 트리면 건너뛴다.
#     "Pipelines must succeed" 로 소스 커밋의 통과가 보장된다. 다른 MR 과 합쳐져 트리가 달라졌거나 직접 push 한 커밋은 전체를 검사한다.
# 파이프라인 실행 때 변수 FULL_TEST=1 을 주면 항상 전체를 검사한다.
set -u

# 테스트·빌드가 읽지 않는 경로. 새 경로를 넣기 전에 src·e2e·설정 파일이 그 경로를 읽지 않는지 확인한다.
DOC_PATHS='^(docs/|specs/|\.claude/|\.codex/|\.agents/|ai/|convention/)|^[^/]+\.md$'

if [ "${FULL_TEST:-}" = "1" ]; then
  exit 1
fi

if [ "${CI_PIPELINE_SOURCE:-}" = "merge_request_event" ]; then
  base="${CI_MERGE_REQUEST_DIFF_BASE_SHA:-}"
  [ -n "$base" ] || exit 1
  # 기본 clone 깊이(20)보다 오래된 분기점이면 그 커밋만 받는다. 트리 비교에는 이력이 필요 없다.
  git cat-file -e "$base^{commit}" 2>/dev/null || git fetch -q --depth=1 origin "$base" || exit 1
  # 이름 변경 감지를 끈다. 켜 두면 원본 경로가 목록에서 빠져 src 를 docs 로 옮긴 변경이 문서 변경으로 판정된다.
  files=$(git diff --name-only --no-renames "$base" HEAD) || exit 1
  [ -n "$files" ] || exit 1
  if printf '%s\n' "$files" | grep -qvE "$DOC_PATHS"; then
    exit 1
  fi
  echo "문서·AI 규칙만 바뀐 MR 이라 검사를 건너뛴다. 바뀐 파일:"
  printf '%s\n' "$files" | sed 's/^/  /'
  exit 0
fi

[ "${CI_COMMIT_BRANCH:-}" = "stage" ] || exit 1
git log -1 --format=%B HEAD | grep -q '^See merge request ' || exit 1
git rev-parse -q --verify 'HEAD^2' >/dev/null || exit 1
git diff --quiet 'HEAD^2' HEAD || exit 1
echo "머지 결과가 MR 에서 통과한 커밋 $(git rev-parse --short 'HEAD^2') 과 같은 코드라 검사를 건너뛴다."
echo "다시 검사하려면 파이프라인을 FULL_TEST=1 로 실행한다."
exit 0
