import { authGet, authPost } from '../lib/auth-handlers';
import { progressGet, progressPost } from '../lib/progress';
const worker = {
  async fetch(request: Request, env: Cloudflare.Env) {
    const path = new URL(request.url).pathname;
    if (path === '/api/progress') return request.method === 'GET' ? progressGet(env.DB, request) : progressPost(env.DB, request);
    return request.method === 'GET' ? authGet(env.DB, request) : authPost(env.DB, request, path.split('/').pop() || '', env.GOOGLE_CLIENT_ID);
  },
};

export default worker;
