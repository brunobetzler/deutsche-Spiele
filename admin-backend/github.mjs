export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export class GitHub {
  constructor(config, fetchImpl = fetch) { this.config = config; this.fetch = fetchImpl; }
  async api(path, token, options = {}) {
    const response = await this.fetch('https://api.github.com' + path, {
      ...options, redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'deutsche-spiele-admin', Authorization: 'Bearer ' + token,
        ...(options.body ? { 'Content-Type': 'application/json' } : {}) }
    });
    if (!response.ok) throw new ApiError(response.status === 409 || response.status === 422 ? 409 : response.status === 401 ? 401 : 502,
      response.status === 401 ? 'GitHub login expired. Sign in again.' : response.status === 409 || response.status === 422 ? 'The source changed. Reload the page before publishing.' : 'GitHub could not complete the request.');
    return response.json();
  }
  async owner(token) {
    const { owner, repo } = this.config;
    const [user, repository] = await Promise.all([
      this.api('/user', token), this.api(`/repos/${owner}/${repo}`, token)
    ]);
    if (repository.full_name?.toLowerCase() !== `${owner}/${repo}`.toLowerCase()
      || user.id !== repository.owner?.id || repository.owner?.type !== 'User'
      || user.login?.toLowerCase() !== owner.toLowerCase() || repository.permissions?.push !== true) {
      throw new ApiError(403, 'Only the owner of this study repository can publish.');
    }
    return { id: user.id, login: user.login };
  }
  async exchange(code, verifier) {
    const response = await this.fetch('https://github.com/login/oauth/access_token', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(15000),
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: this.config.clientId, client_secret: this.config.clientSecret,
        code, code_verifier: verifier, redirect_uri: this.config.origin + '/auth/callback' })
    });
    const result = await response.json();
    if (!response.ok || result.error || typeof result.access_token !== 'string') throw new ApiError(401, 'GitHub sign-in did not succeed. Please try again.');
    return result;
  }
  file(path, token) {
    const { owner, repo, branch } = this.config;
    return this.api(`/repos/${owner}/${repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(branch)}`, token);
  }
  write(path, previous, content, token) {
    const { owner, repo, branch } = this.config;
    return this.api(`/repos/${owner}/${repo}/contents/${path.split('/').map(encodeURIComponent).join('/')}`, token, {
      method: 'PUT', body: JSON.stringify({ message: 'Publish study content: ' + path, sha: previous.sha,
        branch, content: Buffer.from(content, 'utf8').toString('base64') })
    });
  }
}
