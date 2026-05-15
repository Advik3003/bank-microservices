# AVS Bank -- Git Workflow Guide

This document explains the recommended process to review, commit, and push code safely for the AVS Bank microservices project.

---

## 1. Before You Start

Always begin by checking where you are and what has changed.

```bash
git status --short --branch
git branch
git remote -v
```

Check these first:

1. Confirm you are in the correct repository.
2. Confirm the current branch is correct.
3. Confirm whether the project uses `main` or `master`.
4. Confirm a remote such as `origin` is configured.
5. Confirm there are no unexpected files in the working tree.

If the branch is not correct, switch before making the commit:

```bash
git switch master
```

Or, if the project uses `main`:

```bash
git switch main
```

---

## 2. Analyze Changes First

Before staging anything, inspect both tracked and untracked changes.

```bash
git status --short
git diff
git diff --stat
git ls-files --others --exclude-standard
```

Analyze:

1. Which files changed.
2. Whether each change belongs to the same logical task.
3. Whether generated files are expected.
4. Whether any secrets or local-only files were accidentally added.
5. Whether documentation, tests, and configuration match the code changes.

Do not commit these unless intentionally required:

```text
.env
*.key
*.pem
credentials.json
application-local.yml
target/
node_modules/
dist/
.angular/cache/
.idea/workspace.xml
```

---

## 3. Run Project Checks

Run checks based on the area changed.

### Backend

Use Maven from the repository root:

```bash
mvn test
```

For a full package build:

```bash
mvn clean package
```

### Frontend

Use npm from `bank-frontend`:

```bash
cd bank-frontend
npm run build
npm run test:ci
```

### Docker Compose

Validate compose files before pushing infrastructure changes:

```bash
docker compose config --quiet
docker compose -f docker-compose.localstack.yml config --quiet
```

If running the full stack, check service status:

```bash
docker compose ps
```

---

## 4. Stage Carefully

Stage only files that belong to the current task.

```bash
git add <file-or-folder>
```

Examples:

```bash
git add account-service/src/main/java
git add bank-frontend/src/app
git add docs/GIT_WORKFLOW_GUIDE.md
```

After staging, review what will be committed:

```bash
git diff --cached --stat
git diff --cached
git status --short
```

If a wrong file was staged, unstage it:

```bash
git restore --staged <file>
```

---

## 5. Write a Good Commit Message

Use a short message that explains the purpose of the change.

Good examples:

```text
Add Angular frontend and local run support
Fix account balance update after deposits
Document Git commit and push workflow
```

Avoid vague messages:

```text
changes
update
fix bug
final code
```

Commit with:

```bash
git commit -m "Document Git commit and push workflow"
```

---

## 6. Push the Code

First confirm the remote:

```bash
git remote -v
```

If no remote exists, add it:

```bash
git remote add origin <repo-url>
```

Push the current branch:

```bash
git push -u origin master
```

Or, if the project uses `main`:

```bash
git push -u origin main
```

For later pushes on the same branch:

```bash
git push
```

---

## 7. After Pushing

Verify the push completed successfully.

```bash
git status --short --branch
git log --oneline -3
```

Check:

1. The working tree is clean.
2. The latest commit is the one you expected.
3. The branch is tracking the correct remote branch.
4. CI checks pass in the remote repository.
5. The application still runs if the change affects runtime behavior.

---

## 8. Common Problems

### No remote configured

Error:

```text
fatal: 'origin' does not appear to be a git repository
```

Fix:

```bash
git remote add origin <repo-url>
git push -u origin master
```

### Wrong branch

Check:

```bash
git status --short --branch
```

Switch:

```bash
git switch master
```

### Port conflicts during testing

If Docker cannot bind a port, use the configurable compose variables where available:

```bash
API_GATEWAY_HOST_PORT=18080 docker compose up -d
```

In PowerShell:

```powershell
$env:API_GATEWAY_HOST_PORT = "18080"
docker compose up -d
```

### Accidental staged file

Unstage without deleting the file:

```bash
git restore --staged <file>
```

---

## 9. Recommended Checklist

Use this checklist before every push:

1. `git status --short --branch`
2. `git diff`
3. `git ls-files --others --exclude-standard`
4. Run relevant tests and builds.
5. Check for secrets and generated files.
6. `git add` only relevant files.
7. `git diff --cached`
8. `git commit -m "Clear commit message"`
9. `git push`
10. Confirm remote CI or repository status.

