// A stand-in for the three GitHub API calls the app makes, with the same
// status codes: 401 bad key, 404 no access, 409 stale version, 422 missing sha.
import { createHash } from 'node:crypto';

const b64 = (s) => Buffer.from(s, 'utf8').toString('base64');

export class FakeGitHub {
  constructor({ repo, token, isPrivate = true, readonly = false, content = null }) {
    Object.assign(this, { repo, token, isPrivate, readonly, content, offline: false, conflicts: 0, puts: 0, stale: null });
  }
  get sha() { return this.content == null ? null : createHash('sha1').update(this.content).digest('hex'); }
  json() { return JSON.parse(this.content); }
  snapshot() { return this.content; }
  serveStale(content) { this.stale = content; }

  handle(method, url, auth, body) {
    const path = new URL(url).pathname;
    if (auth !== `Bearer ${this.token}`) return [401, { message: 'Bad credentials' }];
    if (!path.toLowerCase().startsWith(`/repos/${this.repo}`.toLowerCase())) return [404, { message: 'Not Found' }];
    const rest = path.slice(`/repos/${this.repo}`.length);
    if (rest === '' && method === 'GET') return [200, { full_name: this.repo, private: this.isPrivate }];
    if (rest !== '/contents/log.json') return [404, { message: 'Not Found' }];
    if (method === 'GET') {
      const content = this.stale ?? this.content;
      if (content == null) return [404, { message: 'Not Found' }];
      return [200, { sha: this.sha, encoding: 'base64', content: b64(content).replace(/(.{60})/g, '$1\n') }];
    }
    if (this.readonly) return [403, { message: 'Resource not accessible by personal access token' }];
    const { content, sha } = JSON.parse(body);
    if (this.content != null && !sha) { this.conflicts++; return [422, { message: '"sha" wasn\'t supplied.' }]; }
    if (this.content != null && sha !== this.sha) { this.conflicts++; return [409, { message: 'does not match' }]; }
    this.content = Buffer.from(content, 'base64').toString('utf8');
    this.puts++;
    return [200, { content: { sha: this.sha } }];
  }

  async fetch(url, options = {}) {
    await new Promise((r) => setTimeout(r, 2));
    if (this.offline) throw new TypeError('Failed to fetch');
    const [status, body] = this.handle(options.method ?? 'GET', url, options.headers?.Authorization, options.body);
    return new Response(JSON.stringify(body), { status });
  }
}
