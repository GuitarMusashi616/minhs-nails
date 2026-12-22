// Publishes catalogue changes as a single commit through the GitHub API.
const DATA = 'catalog/designs.json';

export async function commitCatalog({ owner, repo, branch, token, message, files = [], remove = [], change }) {
  const root = `https://api.github.com/repos/${owner}/${repo}`;
  const api = async (path, { method = 'GET', body, raw } = {}) => {
    const res = await fetch(root + path, {
      method, cache: 'no-store', body: body && JSON.stringify(body),
      headers: { Authorization: `Bearer ${token}`, Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json' },
    });
    if (res.ok) return res.json();
    const why = { 401: 'GitHub did not accept that access token.', 403: 'That token is not allowed to change this repository.', 404: 'That token cannot see this repository.', 409: 'The site changed while publishing. Try again.', 422: 'The site changed while publishing. Try again.' };
    throw new Error(why[res.status] || `GitHub returned an error (${res.status}).`);
  };
  const { object } = await api(`/git/ref/heads/${branch}`);
  const parent = await api(`/git/commits/${object.sha}`);
  const catalog = change(await api(`/contents/${DATA}?ref=${object.sha}`, { raw: true }));

  const tree = [{ path: DATA, mode: '100644', type: 'blob', content: JSON.stringify(catalog, null, 2) + '\n' }];
  for (const f of files) {
    const blob = await api('/git/blobs', { method: 'POST', body: { content: f.base64, encoding: 'base64' } });
    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  for (const path of remove) tree.push({ path, mode: '100644', type: 'blob', sha: null });
  const newTree = await api('/git/trees', { method: 'POST', body: { base_tree: parent.tree.sha, tree } });
  const commit = await api('/git/commits', { method: 'POST', body: { message, tree: newTree.sha, parents: [object.sha] } });
  await api(`/git/refs/heads/${branch}`, { method: 'PATCH', body: { sha: commit.sha } });
  return commit.sha;
}
