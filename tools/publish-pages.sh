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
html=$(git hash-object -w dist/index.html)
empty=$(git hash-object -w --stdin </dev/null)
tree=$(printf '100644 blob %s\t.nojekyll\n100644 blob %s\tindex.html\n' "$empty" "$html" | git mktree)
if [[ "$tree" == "$(git rev-parse "$parent^{tree}")" ]]; then
  echo "This build is already published."
  exit 0
fi
commit=$(git commit-tree "$tree" -p "$parent" -m "Deploy Marble Lab from $(git rev-parse HEAD)")
git push origin "$commit:refs/heads/gh-pages"
