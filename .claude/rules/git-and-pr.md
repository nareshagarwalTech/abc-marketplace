# Git and pull requests

- The orchestrator owns git: it creates the branch `agent/<STORY-KEY>-<slug>`, commits, pushes and opens the PR.
  You only edit files and run local commands. Do not run `git commit`, `git push`, `git checkout`, `gh`.
- Read-only git is fine: `git status`, `git diff`, `git log`, `git show`.
- Your final report (structured output) becomes the PR description: map each acceptance criterion to its test,
  list KB files changed, state the risk tier and any concerns honestly.
- Agents never merge. A person reviews and merges.
