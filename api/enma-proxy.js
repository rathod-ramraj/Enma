const UPSTREAM_ORIGIN = 'https://api.enma.lol';
const SPOOF_ORIGIN = 'https://www.enma.lol';

/** Proxy /enma-api/* requests through Vercel to satisfy upstream Origin checks. */
export default {
  async fetch(request) {
    try {
      const incoming = new URL(request.url);
      const rawPath = (incoming.searchParams.get('__path') || '').replace(/^\/+/, '');
      if (!/^(api|userdata)(\/|$)/.test(rawPath)) {
        return Response.json({ error: 'Not found' }, { status: 404 });
      }

      const upstreamParams = new URLSearchParams(incoming.searchParams);
      upstreamParams.delete('__path');
      const qs = upstreamParams.toString();
      const targetUrl = `${UPSTREAM_ORIGIN}/${rawPath}${qs ? `?${qs}` : ''}`;

      const headers = new Headers();
      headers.set('Origin', SPOOF_ORIGIN);
      headers.set('Referer', `${SPOOF_ORIGIN}/`);
      for (const name of ['accept', 'content-type', 'authorization', 'cookie']) {
        const val = request.headers.get(name);
        if (val) headers.set(name, val);
      }

      const method = request.method.toUpperCase();
      const hasBody = method !== 'GET' && method !== 'HEAD';
      const body = hasBody ? await request.arrayBuffer() : undefined;

      const upstreamRes = await fetch(targetUrl, {
        method,
        headers,
        body: hasBody && body.byteLength > 0 ? body : undefined,
      });

      const outHeaders = new Headers();
      const contentType = upstreamRes.headers.get('content-type');
      if (contentType) outHeaders.set('content-type', contentType);
      const cacheControl = upstreamRes.headers.get('cache-control');
      if (cacheControl) outHeaders.set('cache-control', cacheControl);

      const resBody = method === 'HEAD' ? null : await upstreamRes.arrayBuffer();
      return new Response(resBody, {
        status: upstreamRes.status,
        headers: outHeaders,
      });
    } catch (err) {
      console.error('enma-proxy error:', err);
      return Response.json({ error: 'Upstream proxy error' }, { status: 502 });
    }
  },
};
