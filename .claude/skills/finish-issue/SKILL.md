---
name: finish-issue
description: Close out a Linear issue whose work has merged into main. Checks the merge and that the spec holds the original issue, then deletes the issue from Linear. Use when the user types /finish-issue RED-n.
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

5. **Confirm with the user.** Show the issue title, its URL and the spec path, and wait for a
   clear yes before deleting.

6. **Delete the issue.** The Linear MCP server has no tool for this (checked 2026-10-06), so use
   the GraphQL API with the user's personal key.
   - Read `LINEAR_API_KEY` from the environment, or from `.env.development.local` at the repo
     root, which git ignores. Never print the key or write it anywhere else.
   - Send `mutation { issueDelete(id: "<issue id>") { success } }` to
     `https://api.linear.app/graphql`, with the key in the `Authorization` header.
   - If there is no key, leave the issue in Done. Tell the user it was not deleted, and that a
     personal API key from Linear (Settings → Security & access) set as `LINEAR_API_KEY` enables
     it.

7. **Report** what happened to the issue, and the spec path that now holds its record.
