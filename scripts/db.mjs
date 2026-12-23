// Database and media access for the content scripts: Cloudflare D1 and R2 over the REST API,
// with the same query builder the website uses (src/lib/db). These scripts see every row.
//
// Needs CLOUDFLARE_API_TOKEN in .env.local (D1 Edit and Workers R2 Storage Edit).
import { QueryBuilder } from '../src/lib/db/query.ts';
import { rpc, run } from '../src/lib/db/engine.ts';

const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID || '21e3a49deea2f5ce38b51c6c8365e990';
const DATABASE = 'qenglishit', BUCKETS = { media: 'qenglishit-media', recordings: 'qenglishit-recordings' };
export const mediaUrl = path => `/media/${path}`;
/** Where the public media can be fetched from outside the site. */
export const SITE = process.env.NEXT_PUBLIC_SITE_URL?.startsWith('https://') ? process.env.NEXT_PUBLIC_SITE_URL : 'https://english.hnwuan.io.vn';

function token() {
  if (!process.env.CLOUDFLARE_API_TOKEN) throw new Error('Set CLOUDFLARE_API_TOKEN in .env.local (an API token with D1 Edit and Workers R2 Storage Edit)');
  return process.env.CLOUDFLARE_API_TOKEN;
}

/** Query builder over any { all(sql, params) } database, without access rules. */
export function serviceClient(database) {
  const access = { uid: null, admin: true, service: true };
  return {
    from: table => new QueryBuilder(table, query => run(database, query, access)),
    rpc: (name, args = {}) => rpc(database, name, args, access),
  };
}

export async function openDb() {
  const headers = { Authorization: `Bearer ${token()}` };
  const api = async (path, init = {}) => {
    for (let attempt = 0;; attempt++) {
      const response = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}${path}`, { ...init, headers: { ...headers, ...init.headers }, signal: AbortSignal.timeout(120_000) });
      // Only refusals that did nothing are repeated; anything else is reported to the caller.
      if (response.status !== 429 || attempt >= 5) return response;
      await new Promise(resolve => setTimeout(resolve, (Number(response.headers.get('retry-after')) || 2 ** attempt * 5) * 1000));
    }
  };
  const found = await (await api(`/d1/database?name=${DATABASE}`)).json();
  const id = found.result?.find(d => d.name === DATABASE)?.uuid;
  if (!id) throw new Error(`D1 database ${DATABASE} not found: ${found.errors?.[0]?.message ?? 'check the account'}`);
  const database = {
    async all(sql, params) {
      const reply = await (await api(`/d1/database/${id}/query`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sql, params }) })).json();
      if (!reply.success) throw new Error(reply.errors?.[0]?.message ?? 'D1 request failed');
      return reply.result[0].results;
    },
  };
  const bucket = name => {
    const object = path => `/r2/buckets/${BUCKETS[name]}/objects/${path.split('/').map(encodeURIComponent).join('/')}`;
    const failed = async response => ({ data: null, error: { message: response.status === 404 ? 'Object not found' : `HTTP ${response.status}`, status: response.status } });
    return {
      async upload(path, body, { contentType, cacheControl = '31536000', upsert = false } = {}) {
        if (!upsert) {
          const existing = await api(object(path));
          await existing.body?.cancel();
          if (existing.ok) return { data: null, error: { message: 'The resource already exists' } };
          if (existing.status !== 404) return failed(existing);
        }
        const response = await api(object(path), { method: 'PUT', body, headers: { 'Content-Type': contentType, 'Cache-Control': `public, max-age=${cacheControl}` } });
        return response.ok ? { data: { path }, error: null } : failed(response);
      },
      async download(path) {
        const response = await api(object(path));
        return response.ok ? { data: await response.blob(), error: null } : failed(response);
      },
    };
  };
  return { ...serviceClient(database), database, bucket };
}
