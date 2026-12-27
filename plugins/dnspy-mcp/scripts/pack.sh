#!/usr/bin/env bash
# Rebuild the bundled Windows server from a compatible dnSpy.Mcp source tree.
set -euo pipefail

if [[ $# != 1 || "$1" == "--help" ]]; then
    echo "Usage: bash scripts/pack.sh <dnSpy-source-root>"
    if [[ $# == 1 ]]; then exit 0; fi
    exit 2
fi

plugin="$(cd "$(dirname "$0")/.." && pwd -P)"
repo="$(cd "$1" && pwd -P)"
project="$repo/dnSpy/dnSpy.Mcp"
output="$project/bin/Release/net48"

dotnet build "$project/dnSpy.Mcp.csproj" -c Release -f net48 -v q -nologo
files=("$output"/*.dll "$output/dnSpy.Mcp.exe" "$output/dnSpy.Mcp.exe.config")
for file in "${files[@]}"; do
    if [[ ! -s "$file" ]]; then
        echo "Missing build output: $file" >&2
        exit 1
    fi
done

# Only replace build products. Leave unrelated files and the plugin directory intact.
"$output/dnSpy.Mcp.exe" version
mkdir -p "$plugin/bin"
cp "${files[@]}" "$plugin/bin/"
echo "Copied ${#files[@]} build products to $plugin/bin"
"$plugin/bin/dnSpy.Mcp.exe" version
