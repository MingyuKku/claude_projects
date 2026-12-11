#!/usr/bin/env bash
# 병렬 작업용 git worktree 생성·정리 도우미.
#   scripts/wt.sh new <브랜치>   origin/stage 에서 분기, 로컬 파일 링크, pnpm install
#   scripts/wt.sh rm  <이름>     머지 확인 후 워크트리·로컬 브랜치 정리 (이름 = 폴더 접미사 또는 브랜치)
#   scripts/wt.sh link [이름]    이미 만든 워크트리에 로컬 파일 링크를 다시 건다 (이름이 없으면 메인을 뺀 전부)
#   scripts/wt.sh ls             워크트리 목록
# 폴더는 `../<저장소>-<이름>` 이고 이름은 브랜치에서 `feat/` 같은 앞부분을 떼고 `/` 를 `-` 로 바꾼 것이다.
#   예) chore/worktree-script -> ../bigbird-client-fe-react-worktree-script
# 어느 워크트리에서 실행해도 메인 폴더 기준으로 동작한다.
set -euo pipefail

MAIN="$(cd "$(git rev-parse --git-common-dir)/.." && pwd)"
PREFIX="$(basename "$MAIN")"
# 팀 공통 로컬 파일(.gitignore 에 있는 것). 복사하지 않고 메인 파일에 링크해서 한 곳에서만 고친다.
LINKS=(.env.local .claude/settings.local.json CLAUDE.local.md .claude/figma-cache)
# 개인만 쓰는 로컬 파일은 이 스크립트를 고치지 않고 메인의 `.git/info/wt-links` 에 한 줄에 하나씩 적는다(`#` 은 주석).
# git 폴더 안이라 커밋되지 않고 모든 워크트리가 같은 파일을 본다. 제외 규칙은 new·link 가 링크를 걸 때 자동으로 넣는다.
LOCAL_LIST="$MAIN/.git/info/wt-links"

die() { echo "오류: $*" >&2; exit 1; }
name_of() { local n="${1#*/}"; echo "${n//\//-}"; }
dir_of() { echo "$MAIN/../$PREFIX-$(name_of "$1")"; }

load_local_links() {
  [[ -f "$LOCAL_LIST" ]] || return 0
  local line l dup
  while IFS= read -r line || [[ -n "$line" ]]; do
    line="${line%%#*}"
    line="${line#"${line%%[![:space:]]*}"}"
    line="${line%"${line##*[![:space:]]}"}"
    line="${line%/}"
    [[ -n "$line" ]] || continue
    # 링크를 만들고 지우는 경로에 그대로 쓰이므로 워크트리 밖을 가리키는 항목은 받지 않는다
    [[ "$line" != /* && "/$line/" != */../* ]] || die "$LOCAL_LIST: 저장소 안의 상대 경로만 쓸 수 있음: $line"
    dup=0; for l in "${LINKS[@]}"; do [[ "$l" == "$line" ]] && dup=1; done
    [[ $dup -eq 1 ]] || LINKS+=("$line")
  done < "$LOCAL_LIST"
}

# 메인의 로컬 파일을 워크트리에 링크한다. 링크가 아닌 복사본(워크트리만 다른 값)은 덮어쓰지 않는다.
link_into() {
  local dir="$1" f exclude="$MAIN/.git/info/exclude"
  for f in "${LINKS[@]}"; do
    [[ -e "$MAIN/$f" ]] || continue
    if [[ -e "$dir/$f" && ! -L "$dir/$f" ]]; then
      echo "건너뜀(복사본 있음): $dir/$f" >&2
      continue
    fi
    mkdir -p "$(dirname "$dir/$f")"
    ln -sfn "$MAIN/$f" "$dir/$f"
    # .gitignore 가 링크를 무시하지 못하면(예: `.claude/figma-cache/` 는 디렉터리만 무시) untracked 로 보이므로 로컬에서만 제외한다.
    git -C "$dir" check-ignore -q "$f" || grep -qxF "$f" "$exclude" 2>/dev/null || echo "$f" >> "$exclude"
  done
}

cmd_new() {
  [[ $# -eq 1 && "$1" == */* ]] || die "사용법: wt.sh new <type/브랜치>  예) wt.sh new fix/auth-signup"
  local dir; dir="$(dir_of "$1")"
  [[ ! -e "$dir" ]] || die "이미 있음: $dir"
  git -C "$MAIN" fetch origin
  git -C "$MAIN" worktree add -b "$1" "$dir" origin/stage
  git -C "$dir" branch --unset-upstream 2>/dev/null || true # stage 로 push 되지 않게
  link_into "$dir"
  (cd "$dir" && pnpm install --frozen-lockfile)
  echo "완료: $dir ($1)"
}

cmd_link() {
  [[ $# -le 1 ]] || die "사용법: wt.sh link [이름]  예) wt.sh link auth-signup"
  local dir main_real
  if [[ $# -eq 1 ]]; then
    dir="$(cd "$(dir_of "$1")" && pwd -P)" || die "워크트리 없음: $1"
    link_into "$dir"
    echo "링크 완료: $dir"
    return
  fi
  main_real="$(cd "$MAIN" && pwd -P)"
  while IFS= read -r dir; do
    [[ -d "$dir" && "$(cd "$dir" && pwd -P)" != "$main_real" ]] || continue
    link_into "$dir"
    echo "링크 완료: $dir"
  done < <(git -C "$MAIN" worktree list --porcelain | sed -n 's/^worktree //p')
}

cmd_rm() {
  [[ $# -eq 1 ]] || die "사용법: wt.sh rm <이름>  예) wt.sh rm auth-signup"
  local dir; dir="$(cd "$(dir_of "$1")" && pwd -P)" || die "워크트리 없음: $1"
  # 슬래시 경계로 비교해야 이름이 비슷한 다른 워크트리(-a / -ab)를 오탐하지 않고, -P 로 링크 경로도 실제 경로로 맞춘다
  [[ "$(pwd -P)/" != "$dir/"* ]] || die "지울 워크트리 안에서는 실행할 수 없음. 메인 폴더에서 실행해."
  git -C "$MAIN" fetch origin
  local branch head
  branch="$(git -C "$dir" branch --show-current)"
  # detached HEAD 면 브랜치 이름이 비므로 현재 커밋으로 머지 여부를 확인한다
  head="${branch:-$(git -C "$dir" rev-parse --short HEAD)}"
  [[ -z "$(git -C "$dir" status --porcelain)" ]] || die "커밋 안 된 변경이 있음: $dir"
  if ! git -C "$MAIN" merge-base --is-ancestor "$head" origin/stage; then
    die "$head 가 origin/stage 에 머지되지 않음 (squash 머지면 직접 확인 후 git worktree remove -f)"
  fi
  # 링크 목록 밖의 gitignore 파일은 워크트리와 함께 사라지므로, 아무것도 지우기 전에 중단한다
  local extras=() p skip l
  while IFS= read -r p; do
    p="${p#!! }"; p="${p%/}"
    [[ "$p" =~ ^(node_modules|\.vite|\.playwright-mcp|e2e/\.output|dist|coverage|\.pnpm-store)$ ]] && continue
    [[ "$p" =~ \.tsbuildinfo$ ]] && continue
    [[ "$p" =~ ^\.claude/(\.last-|\.stop-attempts|\.unverified-edits|hook-log\.tsv) ]] && continue
    skip=0; for l in "${LINKS[@]}"; do [[ "$p" == "$l" ]] && skip=1; done
    [[ $skip -eq 1 ]] || extras+=("$p")
  done < <(git -C "$dir" status --porcelain --ignored | grep '^!!' || true)
  [[ ${#extras[@]} -eq 0 ]] || die "링크 목록 밖의 로컬 파일이 있음. 메인으로 옮기거나 버릴지 정한 뒤 다시 실행해: ${extras[*]}"
  # 복사본(링크 아님)이 메인과 다르면 지우면 사라지므로, 아무것도 지우기 전에 중단한다
  local differs=()
  for f in "${LINKS[@]}"; do
    [[ -e "$dir/$f" && ! -L "$dir/$f" ]] && ! diff -rq "$dir/$f" "$MAIN/$f" >/dev/null 2>&1 \
      && differs+=("$f")
  done
  [[ ${#differs[@]} -eq 0 ]] || die "메인과 다른 로컬 파일이 있음. 메인으로 합친 뒤 다시 실행해: ${differs[*]}"
  for f in "${LINKS[@]}"; do [[ -L "$dir/$f" ]] && rm "$dir/$f"; done
  rm -rf "$dir/node_modules/.vite" "$dir/.vite" 2>/dev/null || true
  git -C "$MAIN" worktree remove "$dir"
  if [[ -n "$branch" ]]; then
    git -C "$MAIN" branch -d "$branch" 2>/dev/null || git -C "$MAIN" branch -D "$branch"
  fi
  git -C "$MAIN" worktree prune
  echo "정리 완료: $1 (${branch:-detached $head})"
}

case "${1:-}" in
  new) shift; load_local_links; cmd_new "$@" ;;
  rm) shift; load_local_links; cmd_rm "$@" ;;
  link) shift; load_local_links; cmd_link "$@" ;;
  ls) git -C "$MAIN" worktree list ;;
  *) die "사용법: wt.sh new|rm|link|ls" ;;
esac
