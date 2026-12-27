---
name: commit
description: "Use Git to create a local Conventional Commit from staged changes. 只提交已暂存的改动，保留工作区与远程分支的状态。"
---

# Commit Staged Changes

Create a commit for the currently staged changes following Conventional Commits specification.

## Instructions

1. **Check current state** - Run `git status` and `git diff --staged` to understand what's being committed

2. **Analyze the changes** - Look at:
   - Which files are modified/added/deleted
   - The nature of changes (feature, fix, refactor, docs, etc.)
   - The scope (component/module affected)

3. **Write commit message** following Conventional Commits:
   ```
   <type>(<scope>): <description>

   [optional body]

   [optional footer]
   ```

   Types:
   - `feat`: New feature
   - `fix`: Bug fix
   - `docs`: Documentation only
   - `style`: Formatting, no code change
   - `refactor`: Code change that neither fixes nor adds
   - `perf`: Performance improvement
   - `test`: Adding/updating tests
   - `chore`: Build process, dependencies, etc.

4. **Commit** - Execute the commit (do NOT push)

5. **Confirm** - Report success/failure

## Important

- Do NOT push to remote
- Do NOT modify any files
- Focus ONLY on creating the commit
- If nothing is staged, inform the user and suggest `git add`
- DO NOT MENTION ANY LLM-RELATED INFORMATION OR THAT IT HAS BEEN CO-AUTHORED BY ANYONE!

Use any context supplied with the request to refine the commit message.

## Codex 示例

- 用暂存区的修改生成一条规范提交并提交到本地，不要推送。
