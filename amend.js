const vscode = require('vscode');
const path = require('path');
const git = require('./git');
const { short, ago } = require('./common');

async function pickRepository(api, source) {
  const root = source?.root ?? source?.rootUri?.fsPath;
  if (root) return api.repositories.find(repo => repo.rootUri.fsPath === root);
  if (api.repositories.length <= 1) return api.repositories[0];
  const picked = await vscode.window.showQuickPick(
    api.repositories.map(repo => ({ label: path.basename(repo.rootUri.fsPath), description: repo.rootUri.fsPath, repo })),
    { placeHolder: 'Repository to amend' });
  return picked?.repo;
}

async function pickCommit(root, placeHolder) {
  const limit = vscode.workspace.getConfiguration('gitHistory').get('maxCommits', 100);
  const commits = await git.amendableCommits(root, limit);
  const group = (label, pushed) => {
    const items = commits.filter(commit => commit.pushed === pushed).map(commit => ({
      label: `$(git-commit) ${commit.subject || '(no message)'}`,
      description: `${short(commit.hash)} · ${commit.author}, ${ago(commit.date)}`,
      commit,
    }));
    return items.length ? [{ label, kind: vscode.QuickPickItemKind.Separator }, ...items] : [];
  };
  const picked = await vscode.window.showQuickPick([...group('Not pushed', false), ...group('Already pushed', true)],
    { placeHolder, matchOnDescription: true });
  return picked?.commit;
}

async function saveFiles(root) {
  const dirty = vscode.workspace.textDocuments.filter(doc => {
    const rel = path.relative(root, doc.uri.fsPath);
    return doc.isDirty && doc.uri.scheme === 'file' && !rel.startsWith('..') && !path.isAbsolute(rel);
  });
  if (!dirty.length) return true;
  const choice = await vscode.window.showWarningMessage('Some files have unsaved changes. Save them before amending?',
    { modal: true, detail: dirty.map(doc => path.relative(root, doc.uri.fsPath)).join('\n') }, 'Save All & Amend');
  if (!choice) return false;
  return (await Promise.all(dirty.map(doc => doc.save()))).every(Boolean);
}

async function amendCommit(api, source) {
  const repo = await pickRepository(api, source);
  if (!repo) return;
  const root = repo.rootUri.fsPath;
  if (await git.operationInProgress(root)) throw new Error('Finish or abort the merge, rebase or cherry-pick in progress first.');
  if (!await saveFiles(root)) return;

  const message = repo.inputBox.value.trim();
  const staged = await git.hasStaged(root);
  const tracked = vscode.workspace.getConfiguration('git', repo.rootUri).get('smartCommitChanges') === 'tracked';
  const changes = staged || await git.hasUnstaged(root, tracked);
  if (!changes && !message) {
    vscode.window.showInformationMessage('There are no changes to amend with. To only reword a commit, type its new message in the commit box.');
    return;
  }
  const what = !changes ? 'Reword' : `Add ${staged ? 'staged' : 'all'} changes${message ? ' and the new message' : ''} to`;
  const commit = source?.commit ?? await pickCommit(root, `${what}…`);
  if (!commit) return;

  const result = await vscode.window.withProgress({ location: vscode.ProgressLocation.SourceControl }, async () => {
    if (!staged && changes) await git.stageAll(root, tracked);
    return git.amend(root, commit.hash, message);
  }).finally(() => repo.status());
  if (!result.stopped) {
    if (repo.inputBox.value.trim() === message) repo.inputBox.value = '';
    vscode.window.setStatusBarMessage(`$(check) Amended "${commit.subject}"`, 5000);
    return;
  }

  const abort = await vscode.window.showWarningMessage(
    result.conflicts
      ? `Amending "${commit.subject}" conflicts with later commits. Resolve and stage the conflicts, then press Continue in Source Control.`
      : result.stopped,
    'Abort Amend');
  if (!abort) return;
  await git.abortAmend(root, result).finally(() => repo.status());
  if (message) repo.inputBox.value = message;
}

const commitDropdownProvider = {
  getCommands() {
    const commands = [];
    commands.map = fn => [fn({ command: 'gitHistory.amendCommit', title: '$(git-commit) Commit (Amend Earlier)' })]
      .map(entry => ({ ...entry, command: 'gitHistory.amendCommit', arguments: entry.arguments.slice(0, 1) }));
    return commands;
  },
};

function registerAmendCommand(context, api) {
  context.subscriptions.push(api.registerPostCommitCommandsProvider(commitDropdownProvider));
  context.subscriptions.push(vscode.commands.registerCommand('gitHistory.amendCommit', async source => {
    try {
      await amendCommit(api, source);
    } catch (err) {
      vscode.window.showErrorMessage(err.message);
    }
  }));
}

module.exports = { registerAmendCommand };
