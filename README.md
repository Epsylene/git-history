# Git History

Four views in the Source Control sidebar.

Following the active editor:

- **File History**: commits that touched the current file, following renames.
- **Line History**: commits that touched the selected lines (or the cursor's line), using `git log -L`. Uncommitted edits are taken into account: line numbers are mapped back to `HEAD`, and an "Uncommitted changes" entry shows up when the selection has local edits.

And for the open repositories:

- **Stashes**: stashes of each repository (directly at the top when there's only one). Expand one to see its files, untracked ones included, and click a file for its diff. Inline buttons open all its changes in one diff tab, apply, pop or drop it (dropping asks first). The `+` in the title stashes the current changes with an optional message; its `…` menu has the variant that includes untracked files. The stash button in the title of the **Changes** view does the same as the `+`.
- **Branch Changes**: what the current branch has on top of a base branch, like a pull request: its **Commits** (expand one for its files) and the **Files Changed** since the merge base. The base defaults to the remote's default branch (`origin/HEAD`), else `main` or `master`; the title bar's compare button picks another branch or tag, per repository and workspace. The multi-diff button opens every changed file in one diff tab. Above them, the open file's own group shows how it changed on the branch: **Changes on this branch** diffs it from the merge base to the working file (uncommitted edits included), followed by the branch's commits that touched it.

In the history views, click a commit to open its diff for the file. Right-click for: open the file at that revision, compare it with the working file, copy the hash or message.

The File History title bar's compare button (also **Git History: Compare File with Branch or Tag…** in the command palette) diffs the current file, unsaved edits included, with its version on a branch, tag, or any revision typed in (a hash, `HEAD~3`…). It follows renames between the two.

**Commit (Amend Earlier)**, in the Commit button's dropdown, the Source Control `…` menu, the command palette and the right-click menu of Branch Changes' commits, is **Commit (Amend)** for any commit since the last merge: it adds the staged changes (or all changes if none are staged) to the commit you pick, then rebases the later ones on top. A message in the commit box replaces the commit's; leave it empty to edit the commit's message in an editor tab, as **Commit (Amend)** does (accept to amend, discard or empty it to cancel; without `git.useEditorAsCommitInput` an empty box keeps the message). If later commits conflict, resolve and continue as in any rebase, or press **Abort Amend** to get back to where you were, with the changes staged.

`gitHistory.maxCommits` (default 100) sets how many commits load at once; "Load more…" fetches the next batch.

The views can be dragged elsewhere (Explorer, panel…) or hidden from the Source Control `…` menu.

## Installation

The extension isn't on the Marketplace. Download `git-history.vsix` from the [latest release](https://github.com/epsylene/git-history/releases/latest), then:

```sh
code --install-extension git-history.vsix
```

(or **Extensions: Install from VSIX…** in the command palette). It needs VS Code 1.100 or later, with the built-in Git extension enabled.

### From source

With Node.js installed:

```sh
git clone https://github.com/epsylene/git-history.git
cd git-history
npm run package
code --install-extension git-history.vsix --force
```

Reload the VS Code window afterwards. To update, pull and run the last two commands again.
