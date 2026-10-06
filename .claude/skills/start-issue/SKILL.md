---
name: start-issue
description: Start work on a Linear issue. Reads the issue, creates the git branch with Linear's branch name, and creates its Spec Kit spec in specs/NNN-slug with the issue copied verbatim. Use when the user types /start-issue RED-n or asks to start a Linear issue.
argument-hint: 'RED-12 [extra context for the spec]'
user-invocable: true
---

## Input

```text
$ARGUMENTS
```

The first token is the Linear identifier (`RED-12`). Anything after it is extra context for the
spec, given by the user.

## Steps

1. **Linear access.** The repo's `.mcp.json` registers the Linear MCP server. Load its tools with
   ToolSearch (query `linear`). If none are available, stop and tell the user to approve the
   server and log in with `/mcp`. Never write a spec from memory or from a guess of what the issue
   says.

2. **Read the issue.** Collect:
   - identifier, number, title and description;
   - state, project, milestone and labels;
   - comments;
   - URL;
   - `branchName`, which is Linear's suggested git branch.

   If the issue does not exist, stop.

3. **Check for a resume.** Zero-pad the issue number to three digits: `RED-12` gives `012`.
   - If a folder `specs/012-*` already exists, this issue was started before. Switch to its
     branch, point the user to the folder and stop.
   - Never touch another issue's spec folder.

4. **Create the branch.** The working tree must have no staged or modified tracked files; untracked
   noise is fine. Then run `git switch -c <branchName> main`. Linear's GitHub integration links
   the branch to the issue only through this name, so never invent another one. Do not commit or
   push.

5. **Write the spec.** Choose a 2–4 word kebab-case slug from the title, with the same rule
   `/speckit-specify` uses for short names. Then invoke the `speckit-specify` skill:
   - set `SPECIFY_FEATURE_DIRECTORY=specs/012-<slug>`;
   - pass as the feature description the issue title, its description and the user's extra
     context.

6. **Fill the Linear parts of the spec.** In `spec.md`:
   - set `**Linear**` to the identifier and URL;
   - set `**Feature Branch**` to `branchName`;
   - paste the issue verbatim into **Original Issue**: title, description, project, milestone,
     labels and the comments that changed the scope. The issue is deleted from Linear after the
     merge, so this section is the permanent record.

7. **Move the issue to In Progress** in Linear.

8. **Report back:**
   - the branch and the spec path;
   - any `[NEEDS CLARIFICATION]` markers;
   - the next command: `/speckit-clarify` if there are open questions, otherwise
     `/speckit-plan`.
