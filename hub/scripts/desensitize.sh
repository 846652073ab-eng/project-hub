#!/usr/bin/env bash
# desensitize.sh - 开源项目脱敏流水线（扫描 -> 造表达式 -> 备份 -> 洗历史 -> 验收）
# 版本 2026-12-03 | 配套 notes/DESENSITIZE.md
# 纪律：默认只读扫描；动历史必须 --apply 且 --yes 双闸；动前必备份。
set -uo pipefail

REPO=""; OUT=""; APPLY=0; YES=0; REPLACE_META=1; DEL_PATHS=1; REUSE=0
RED=$'\033[31m'; GRN=$'\033[32m'; YEL=$'\033[33m'; DIM=$'\033[2m'; RST=$'\033[0m'

usage() {
cat <<'EOF'
用法: desensitize.sh --repo <仓库路径> [选项]

必填:
  --repo PATH   目标 git 仓库（只读扫描也必填）

选项:
  --out DIR     报告与中间件输出目录（默认 <repo>/../desens-<时间戳>）
  --apply       执行历史重写（git-filter-repo），默认只扫描
  --yes         与 --apply 连用，确认不可回滚
  --no-meta     不改提交者邮箱（默认改）
  --no-del      不删敏感文件（默认删 .env/log/pcap/pem/db 等）
  --keep-tmp    保留中间件（默认即保留）
  -h, --help    本帮助

退出码: 0 干净/成功 | 1 参数错 | 2 依赖缺 | 3 有残留 | 4 未确认
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --repo) REPO="$2"; shift 2;;
    --out) OUT="$2"; shift 2;;
    --apply) APPLY=1; shift;;
    --yes) YES=1; shift;;
    --no-meta) REPLACE_META=0; shift;;
    --no-del) DEL_PATHS=0; shift;;
    --keep-tmp) shift;;
    --reuse) REUSE=1; shift;;
    -h|--help) usage; exit 0;;
    *) echo "未知参数: $1"; usage; exit 1;;
  esac
done

info(){ printf '%s[+]%s %s\n' "$GRN" "$RST" "$*"; }
warn(){ printf '%s[!]%s %s\n' "$YEL" "$RST" "$*"; }
err(){  printf '%s[x]%s %s\n' "$RED" "$RST" "$*"; }
dim(){  printf '%s    %s%s\n' "$DIM" "$*" "$RST"; }

[ -n "$REPO" ] || { usage; exit 1; }
[ -d "$REPO" ] || { err "目录不存在: $REPO"; exit 1; }
REPO="$(cd "$REPO" && pwd)"
[ -d "$REPO/.git" ] || { err "不是 git 仓库: $REPO"; exit 2; }

STAMP="$(date +%Y%m%d-%H%M%S)"
[ -n "$OUT" ] || OUT="$(cd "$REPO/.." && pwd)/desens-$STAMP"
mkdir -p "$OUT" || { err "无法创建输出目录 $OUT"; exit 1; }
EXP="$OUT/expressions.txt"; DEL="$OUT/del-paths.txt"; RPT="$OUT/REPORT.md"
BKP=""; RESIDUE=0

need(){ command -v "$1" >/dev/null 2>&1; }
need git || { err "缺 git"; exit 2; }
HAS_FR=0; need git-filter-repo && HAS_FR=1
HAS_GL=0; need gitleaks && HAS_GL=1
HAS_TH=0; need trufflehog && HAS_TH=1
need rg || warn "缺 ripgrep(rg)，内网扫描降级为 grep"

if [ "$APPLY" = 1 ] && [ "$YES" != 1 ]; then
  err "历史重写不可回滚，必须加 --yes 确认"; exit 4
fi
if [ "$APPLY" = 1 ] && [ "$HAS_FR" != 1 ]; then
  err "缺 git-filter-repo: pip install git-filter-repo"; exit 2
fi

cd "$REPO" || exit 2
BRANCH="$(git rev-parse --abbrev-ref HEAD 2>/dev/null || echo detached)"
HEAD_SHA="$(git rev-parse --short HEAD 2>/dev/null || echo none)"
OBJ_BEFORE="$(git count-objects -vH 2>/dev/null | awk -F': ' '/size-pack/{print $2}')"
[ -n "$OBJ_BEFORE" ] || OBJ_BEFORE="unknown"

info "仓库 $REPO"
dim "分支 $BRANCH | HEAD $HEAD_SHA | 分包体积 $OBJ_BEFORE"
dim "输出 $OUT"

# ---------- 1. 扫描当前树 ----------
SCAN_TREE="$OUT/scan-tree.txt"; : > "$SCAN_TREE"
{
  echo "## 敏感文件（扩展名）"
  git ls-files | grep -Ei '\.(db|sqlite|sqlite3|dump|bak|log|pcap|har|csv|xlsx|xls|pem|key|p12|pfx|jks|keystore)$' || true
  echo; echo "## 环境与配置真值"
  git ls-files | grep -Ei '(^|/)\.env(\..*)?$|(^|/)config\.(json|ya?ml|ini|toml)$' || true
  echo; echo "## 内网地址 / 内部域名"
  if need rg; then
    rg -n --no-heading -g '!*.lock' -g '!node_modules' \
      '(10\.[0-9]{1,3}\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.|\.[a-z0-9-]+\.corp\b)' . 2>/dev/null | head -200 || true
  else
    grep -rInE '(10\.[0-9]{1,3}\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.|\.corp\b)' --exclude='*.lock' . | head -200 || true
  fi
  echo; echo "## 私钥与常见凭据形态"
  git grep -nE 'BEGIN (RSA|OPENSSH|EC|PGP|DSA) PRIVATE KEY|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{16,}|ghp_[A-Za-z0-9]{36}' || true
  echo; echo "## 个人邮箱"
  git grep -noE '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}' | grep -vi 'noreply\|example\.\|users\.' | head -100 || true
} >> "$SCAN_TREE" 2>/dev/null

TREE_HITS="$(awk 'NF{n++} END{print n+0}' "$SCAN_TREE")"
info "当前树扫描完成: $TREE_HITS 行命中 -> $SCAN_TREE"

# ---------- 2. 扫描历史 ----------
SCAN_HIST="$OUT/scan-history.txt"; : > "$SCAN_HIST"
{
  echo "## 历史提交者邮箱（去重）"
  git log --all --format='%ae' | sort -u | head -100
  echo; echo "## 历史里出现过的凭据形态"
  for pat in 'AKIA' 'BEGIN RSA PRIVATE KEY' 'BEGIN OPENSSH PRIVATE KEY' 'sk-live' 'ghp_'; do
    n=$(git log --all -S "$pat" --oneline 2>/dev/null | wc -l | tr -d ' ')
    if [ "$n" -gt 0 ]; then echo "命中 [$pat] : $n 个提交"; git log --all -S "$pat" --oneline | head -5; fi
  done
  echo; echo "## 提交信息里的线索"
  git log --all --oneline | grep -Ei 'token|password|密码|http://10\.|http://192\.168|secret' | head -50 || true
  echo; echo "## 分支"
  git branch -a | head -50
} >> "$SCAN_HIST" 2>/dev/null
info "历史扫描完成 -> $SCAN_HIST"

# ---------- 3. 生成表达式 ----------
if [ "$REUSE" = 1 ] && [ -s "$EXP" ]; then
  info "复用已有 expressions.txt / del-paths.txt（跳过重新生成）"
  EXPN=$(awk '/==>/{n++} END{print n+0}' "$EXP")
  DELN=$(awk 'NF{n++} END{print n+0}' "$DEL")
else
: > "$EXP"
add_exp(){ if [ -n "$1" ] && [ -n "$2" ]; then printf 'literal:%s==>%s\n' "$1" "$2" >> "$EXP"; fi; }

{
  echo "# 自动生成 $(date '+%F %T') | 仓库 $(basename "$REPO")"
  echo "# 语法: literal:<原文>==>替文 | regex:<正则>==>替文"
  echo "# --- AUTO ---"
} >> "$EXP"

git log --all --format='%ae' 2>/dev/null | sort -u | grep -viE 'noreply|users\.github|^\s*$' | while read -r em; do
  add_exp "$em" "user@users.noreply.github.com"
done

{
  git grep -hoE '[a-z0-9.-]+\.(corp|internal|intra|lan)(\.[a-z]{2,})?\b' 2>/dev/null
  git grep -hoE '1(0|72|92)\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}' 2>/dev/null
} | sort -u | head -50 | while read -r host; do
  add_exp "$host" "internal.example.com"
done

printf '%s\n' \
  'regex:(?i)(AKIA[0-9A-Z]{16})==>AKIA_REDACTED' \
  'regex:(sk-[A-Za-z0-9]{16,})==>sk-REDACTED' \
  'regex:(ghp_[A-Za-z0-9]{36})==>ghp_REDACTED' \
  'regex:(?i)(xox[baprs]-[A-Za-z0-9-]{10,})==>xox_REDACTED' \
  'regex:(?i)(authorization:\s*bearer\s+)[A-Za-z0-9._-]{10,}==>\1REDACTED' \
  'regex:(?i)(password\s*[=:]\s*)[^"\x27\s,}]{4,}==>\1REDACTED' \
  'regex:(//[^:/@\s]+:)[^@/\s]+(@)==>\1REDACTED\2' \
  >> "$EXP"

{
  echo "# --- MANUAL（手工补语义替换，工具自动不出来） ---"
  echo "# literal:张三==>用户A"
  echo "# literal:客户XX公司==>客户A"
  echo "# literal:admin123==>CHANGEME"
} >> "$EXP"

: > "$DEL"
if [ "$DEL_PATHS" = 1 ]; then
  git ls-files | grep -Ei '\.(db|sqlite|sqlite3|dump|bak|pcap|har|pem|key|p12|pfx|jks|keystore)$' >> "$DEL" || true
  git ls-files | grep -Ei '(^|/)\.env(\.[^/]*)?$' >> "$DEL" || true
  git ls-files | grep -Ei '(^|/)logs?/.*\.log$' >> "$DEL" || true
  sort -u -o "$DEL" "$DEL"
fi
EXPN=$(awk '/==>/{n++} END{print n+0}' "$EXP")
DELN=$(awk 'NF{n++} END{print n+0}' "$DEL")
fi
info "表达式 $EXPN 条 | 待删文件 $DELN 个"
dim "语义替换补在: $EXP 的 MANUAL 区"

dup=$(grep '^literal:' "$EXP" | cut -d'>' -f1 | sed 's/^literal://' | sort | uniq -d)
if [ -n "$dup" ]; then warn "同一字面量重复（后者覆盖前者）: $dup"; fi

# ---------- 4. 备份 + 5. 重写 ----------
if [ "$APPLY" = 1 ]; then
  BKP="$(dirname "$REPO")/$(basename "$REPO").bak-$STAMP"
  info "备份 -> $BKP"
  cp -r "$REPO" "$BKP" || { err "备份失败，中止"; exit 3; }
  dim "备份体积 $(du -sh "$BKP" 2>/dev/null | cut -f1)"

  if [ "$EXPN" -gt 0 ]; then
    info "filter-repo --replace-text"
    git filter-repo --replace-text "$EXP" --force || { err "replace-text 失败"; exit 3; }
  fi
  if [ "$DELN" -gt 0 ]; then
    info "filter-repo --invert-paths --paths-from-file"
    git filter-repo --invert-paths --paths-from-file "$DEL" --force || { err "删文件失败"; exit 3; }
  fi
  if [ "$REPLACE_META" = 1 ]; then
    info "重写提交者邮箱"
    git filter-repo --email-callback 'return email.replace(b"@corp.com", b"@users.noreply.github.com")' --force >/dev/null 2>&1 || warn "身份重写跳过"
  fi
  git reflog expire --expire=now --all >/dev/null 2>&1
  git gc --prune=now --aggressive >/dev/null 2>&1
  info "历史重写完成"
fi

# ---------- 6. 验收 ----------
VER="$OUT/verify.txt"; : > "$VER"
{
  echo "## 1 全历史反查（原值搜不到才算清）"
  grep '^literal:' "$EXP" 2>/dev/null | sed 's/^literal://' | cut -d'>' -f1 | while read -r v; do
    [ -z "$v" ] && continue
    hit=$(git rev-list --all 2>/dev/null | xargs -r git grep -l -F "$v" 2>/dev/null | head -3)
    if [ -n "$hit" ]; then echo "RESIDUE [$v] -> $hit"; else echo "PASS [$v]"; fi
  done
  echo; echo "## 2 扫描器复扫"
  if [ "$HAS_GL" = 1 ]; then gitleaks detect --source . --no-banner -v 2>&1 | tail -20; else echo "SKIP gitleaks 未安装"; fi
  if [ "$HAS_TH" = 1 ]; then trufflehog git "file://$REPO" --only-verified 2>&1 | tail -20; else echo "SKIP trufflehog 未安装"; fi
  echo; echo "## 3 对象体积"
  git count-objects -vH
  echo; echo "## 4 语义抽样（工具查不出的）"
  if need rg; then rg -n '客户|内部|测试账号|临时密码|上线前' --glob '!*.lock' 2>/dev/null | head -30 || true
  else grep -rInE '客户|内部|测试账号' . 2>/dev/null | head -30 || true; fi
} >> "$VER" 2>&1

RESIDUE=$(awk '/^RESIDUE/{n++} END{print n+0}' "$VER")
PASSED=$(awk '/^PASS /{n++} END{print n+0}' "$VER")

# ---------- 7. 报告 ----------
if [ -n "$BKP" ]; then BKLINE="$BKP"; else BKLINE="无（只读模式）"; fi
{
  echo "# 脱敏报告 · $(basename "$REPO")"
  echo
  echo "- 时间: $(date '+%F %T')"
  echo "- 仓库: $REPO"
  echo "- 分支/HEAD: $BRANCH / $HEAD_SHA"
  if [ "$APPLY" = 1 ]; then echo "- 模式: APPLY 已重写"; else echo "- 模式: SCAN 只读"; fi
  echo "- 备份: $BKLINE"
  echo "- 表达式: $EXPN 条"
  echo "- 待删文件: $DELN 个"
  echo "- 验收: PASS $PASSED | RESIDUE $RESIDUE"
  echo
  echo "## 残留"
  grep '^RESIDUE' "$VER" 2>/dev/null || echo "无"
  echo
  echo "## 必须人工补的三件事"
  echo "1. expressions.txt 的 MANUAL 区：人名/客户名/内部代号，工具自动不出来。"
  echo "2. 真凭据（AK/SK/token）：脱敏不等于安全，必须吊销重签。"
  echo "3. 老 fork 与协作者：通知 re-clone，否则下次 push 带回归历史。"
  echo
  echo "## 中间件"
  echo "- scan-tree.txt / scan-history.txt / expressions.txt / del-paths.txt / verify.txt"
} > "$RPT"

echo
info "报告 -> $RPT"
if [ "$APPLY" != 1 ]; then warn "只读模式。确认无误后加 --apply --yes 执行。"; fi
if [ "$RESIDUE" -gt 0 ]; then err "验收未通过: $RESIDUE 处残留，见 $VER"; exit 3; fi
info "验收通过"
exit 0
