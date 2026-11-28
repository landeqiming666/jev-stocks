#!/bin/bash
set -euo pipefail

fail() { printf '\n%s\n' "$*" >&2; exit 1; }
say() { printf '\n%s\n' "$*"; }

mode=${1:-}
case "$mode" in demo|build) ;; *) fail '用法：mac.sh demo 或 mac.sh build' ;; esac
[[ $(uname -s) == Darwin ]] || fail '请在 Apple 芯片的 Mac 上运行此文件。'
[[ $(uname -m) == arm64 ]] || fail '此版本需要 Apple 芯片及原生 arm64 工具链。'
major=$(/usr/bin/sw_vers -productVersion)
[[ ${major%%.*} -ge 13 ]] || fail '此版本需要 macOS 13 或更高版本。'

pack=$(cd -- "$(dirname -- "$0")/.." && pwd -P)
source_dir="${SENTINEL_MAC_SOURCE_DIR:-$pack/source}"
desktop="$source_dir/apps/desktop"
[[ -f "$desktop/src-tauri/tauri.conf.json" ]] || fail '源文件不完整。请重新解压整个 ZIP。'
export PATH="${PATH:-/usr/bin:/bin}:/opt/homebrew/bin:/usr/local/bin:$HOME/.local/bin:$HOME/.cargo/bin"

missing=''
for tool in python3 uv node pnpm rustc cargo; do
  if ! command -v "$tool" >/dev/null 2>&1; then missing="$missing $tool"; fi
done
if [[ -n "$missing" ]]; then
  fail "缺少工具：$missing。请先参照同目录的『先读我.txt』准备开发环境。"
fi
/usr/bin/xcode-select -p >/dev/null 2>&1 || fail '缺少 Xcode 命令行工具。'
[[ $(node -p 'process.versions.node.split(".")[0]') == 26 ]] || fail '源码锁定 Node.js 26，请在当前终端选中该版本。'
[[ $(node -p 'process.arch') == arm64 ]] || fail '请使用 arm64 版 Node.js。'
case "$(rustc -vV)" in *'host: aarch64-apple-darwin'*) ;; *) fail '请使用 arm64 版 Rust 工具链。' ;; esac
python3 -c 'import sys; assert sys.version_info >= (3, 9)' || fail '系统入口脚本需要 Python 3.9 或更高版本。'

if [[ "$mode" == demo ]]; then
  say '准备离线演示所用的锁定依赖。首次安装需要联网。'
  (cd "$source_dir/core" && uv sync --locked --no-dev --python 3.12)
  (cd "$desktop" && pnpm install --frozen-lockfile)
  export SENTINEL_OFFLINE=1
  export SENTINEL_CORE_CMD='uv run --offline --locked --no-dev --project core python -m sentinel'
  export SENTINEL_DATA_DIR="$pack/演示数据"
  mkdir -p -- "$SENTINEL_DATA_DIR"
  say '窗口启动后，在「设置 → 载入演示数据」进入演示。'
  exec python3 "$source_dir/scripts/dev.py"
fi

work="$pack/build-cache"
output="$pack/Mac应用"
mkdir -p -- "$work" "$output"
[[ ! -e "$output/Sentinel.app" ]] || fail 'Mac应用/Sentinel.app 已存在。请先将上一版移到其他目录。'

say '准备 Apple 芯片版的 Python 3.12 和锁定依赖。'
export UV_PYTHON_INSTALL_DIR="$work/python"
uv python install 3.12
managed_python=$(uv python find --managed-python 3.12)
runtime_root=$("$managed_python" -c 'import sys; print(sys.base_prefix)')
[[ -x "$runtime_root/bin/python3.12" ]] || fail '找不到可嵌入的 Python 3.12 解释器。'
export UV_PROJECT_ENVIRONMENT="$work/core-env"
uv sync --project "$source_dir/core" --python "$managed_python" --locked --no-dev --no-install-project
site="$UV_PROJECT_ENVIRONMENT/lib/python3.12/site-packages"
[[ -d "$site" ]] || fail '找不到锁定的后端依赖。'

say '构建 Tauri 原生应用。首次依赖下载和编译可能需要较长时间。'
export CARGO_TARGET_DIR="$work/tauri-target"
(
  cd "$desktop"
  pnpm install --frozen-lockfile
  VITE_RPC=tauri pnpm tauri build --bundles app --target aarch64-apple-darwin
)
raw_app="$CARGO_TARGET_DIR/aarch64-apple-darwin/release/bundle/macos/Sentinel.app"
[[ -d "$raw_app" ]] || fail 'Tauri 未生成预期的 Sentinel.app。'

stage=$(/usr/bin/mktemp -d "$work/stage.XXXXXXXX")
app="$stage/Sentinel.app"
/usr/bin/ditto "$raw_app" "$app"
resources="$app/Contents/Resources"
/usr/bin/ditto "$source_dir/resources" "$resources"
/usr/bin/ditto "$runtime_root" "$resources/python"
/usr/bin/ditto "$site" "$resources/python/lib/python3.12/site-packages"
/usr/bin/ditto "$source_dir/core/sentinel" "$resources/python/lib/python3.12/site-packages/sentinel"

say '为本机测试签名，并验证内嵌的 Python 核心与演示数据。'
while IFS= read -r -d '' binary; do
  case "$(/usr/bin/file -b "$binary")" in
    *Mach-O*executable*|*Mach-O*bundle*|*Mach-O*shared\ library*)
      /usr/bin/codesign --force --sign - "$binary" ;;
  esac
done < <(/usr/bin/find "$resources/python" -type f -print0)
/usr/bin/codesign --force --sign - "$app"
/usr/bin/codesign --verify --deep --strict "$app"
python3 "$pack/packaging/smoke_bundle.py" "$app"
/usr/bin/codesign --verify --deep --strict "$app"

/bin/mv -- "$app" "$output/Sentinel.app"
say "已生成：$output/Sentinel.app"
printf '%s\n' '打开应用，进入「设置 → 载入演示数据」，再到「今天」「交易」「风险」检查页面。'
