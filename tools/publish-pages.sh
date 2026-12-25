#!/usr/bin/env bash
# Publish a tested standalone build to the branch served by GitHub's Pages action.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
if [[ -n $(git status --porcelain --untracked-files=normal) ]]; then
  echo "Commit source changes before publishing so the build can be traced to its commit." >&2
  exit 1
fi
npm test
npm run build
git fetch origin refs/heads/gh-pages
parent=$(git rev-parse FETCH_HEAD)
# Stage the complete site (including the printable catalog) in an isolated index.
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
export GIT_INDEX_FILE="$stage/index"
touch dist/.nojekyll
git --work-tree="$PWD/dist" add --force --all
tree=$(git write-tree)
git cat-file -e "$tree:index.html"
git cat-file -e "$tree:print/marble-lab-stl.zip"
if [[ "$tree" == "$(git rev-parse "$parent^{tree}")" ]]; then
  echo "This build is already published."
  exit 0
fi
commit=$(git commit-tree "$tree" -p "$parent" -m "Deploy Marble Lab from $(git rev-parse HEAD)")
git push origin "$commit:refs/heads/gh-pages"
