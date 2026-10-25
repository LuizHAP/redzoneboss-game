---
name: finish-issue
description: Close out a Linear issue whose work has merged into main. Checks the merge and that the spec holds the original issue, deletes the issue from Linear, then removes the issue's worktree and local branch. Use when the user types /finish-issue RED-n.
argument-hint: 'RED-12'
user-invocable: true
---

## Input

```text
$ARGUMENTS
```

The first token is the Linear identifier (`RED-12`).

## Steps

1. **Linear access.** The repo's `.mcp.json` registers the Linear MCP server. Load it with
   ToolSearch (query `linear`). If it is missing, stop and tell the user to approve the server
   and log in with `/mcp`.

2. **Find the spec.** Zero-pad the issue number (`RED-12` gives `012`) and find
   `specs/012-*/spec.md`. Stop if there is none.

3. **Check the record.** The spec's **Original Issue** section must contain the issue text, not
   the template placeholder.
   - If it holds only the placeholder, read the issue from Linear and show the user what is
     missing.
   - Do not delete anything until that text is committed to `main`.

4. **Check the merge.** At least one of these must be true:
   - a pull request whose title contains the identifier is merged into `main`
     (`gh pr list --state merged --search "RED-12"`);
   - the issue's branch is an ancestor of `main` (`git merge-base --is-ancestor <branch> main`).

   If neither holds, stop: the work has not landed.

5. **Confirm with the user.** Show the issue title, its URL, the spec path, and the worktree and
   local branch that step 7 will remove. Also say whether step 7 will stop a `yarn dev` running from
   that worktree. Wait for a clear yes before deleting anything.

6. **Delete the issue.** The Linear MCP server has no tool for this (checked 2026-10-06), so use
   the GraphQL API with the user's personal key.
   - Read `LINEAR_API_KEY` from the environment, or from `.env.development.local` at the repo
     root, which git ignores. Never print the key or write it anywhere else.
   - Send `mutation { issueDelete(id: "<issue id>") { success } }` to
     `https://api.linear.app/graphql`, with the key in the `Authorization` header.
   - If there is no key, leave the issue in Done. Tell the user it was not deleted, and that a
     personal API key from Linear (Settings → Security & access) set as `LINEAR_API_KEY` enables
     it.

7. **Remove the worktree and the local branch.** Worktrees live at `.worktrees/<issue>`
   (`.worktrees/red-12`); `git worktree list` shows the one on the issue's branch. Run every
   command from the main checkout, never from inside the worktree.
   - The user's `yarn dev` may run from that worktree. Check `lsof -iTCP:3000 -sTCP:LISTEN` and
     `lsof -iTCP:3001 -sTCP:LISTEN`. When a listener's working directory
     (`lsof -a -p <pid> -d cwd`) is inside the worktree, stop that stack yourself; the owner asked
     for this on 2026-10-14:
     - read the listener's process group (`ps -o pgid= -p <pid>`);
     - check that the group's processes are `node` or `yarn` running from the worktree, and never a
       shell;
     - send the group `SIGTERM` (`kill -TERM -<pgid>`, what Ctrl+C does), then wait until 3000 and
       3001 are free, about 15 seconds;
     - send `SIGKILL` only to a process that still listens from the worktree after that.

     Tell the user it was stopped. Leave servers that run from anywhere else alone, and never start
     them.
   - Stop if `git -C <worktree> status --porcelain --untracked-files=no` lists anything, or if the
     branch has commits its remote does not; show them to the user.
   - Untracked files block `git worktree remove`. When they are only tool output (`.claude-flow/`,
     `.swarm/`, `agentdb.rvf*`, `.claude/proven-config*`), use `git worktree remove --force`;
     otherwise show them and ask. Ignored files (`node_modules`, the `.env` copies) go with it.
   - Then `git worktree prune` and `git branch -D <branch>`. Pull requests here are squash-merged,
     so `git branch -d` refuses a merged branch; step 4 is what proves the merge.
   - Leave the remote branch alone unless the user asks.
   - Fast-forward the main checkout (`git pull --ff-only` on `main`).

8. **Dashboards.** When the merged pull request changed `packages/website/lib/analytics/` (new
   events or charts), run `/sync-dashboards` so Redzone's PostHog shows them. If the connector does
   not reach Redzone's project, say the dashboards are still to sync.

9. **Report** what happened to the issue, the worktree, the branch and the dashboards, and the spec
   path that now holds the issue's record.
