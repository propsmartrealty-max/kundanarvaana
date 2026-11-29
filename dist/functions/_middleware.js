// Cloudflare Pages Edge Middleware
// Enforces 301 Permanent Redirect to canonical Apex domain: https://kundanarvaana.in
// Strips www, resolves canonical conflicts, and secures edge SEO headers for Googlebot

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const hostname = url.hostname.toLowerCase();

  // 1. Permanent 301 Redirect for www.kundanarvaana.in to apex kundanarvaana.in
  if (hostname === 'www.kundanarvaana.in') {
    url.hostname = 'kundanarvaana.in';
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 301);
  }

  // 2. Permanent 301 Redirect for staging domains (*.pages.dev, *.github.io)
  if (hostname.endsWith('.pages.dev') || hostname.endsWith('.github.io')) {
    url.hostname = 'kundanarvaana.in';
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 301);
  }

  // 3. Force HTTPS protocol
  if (url.protocol === 'http:') {
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 301);
  }

  // 4. Fetch the response for canonical requests
  const response = await context.next();

  // 5. Inject Canonical Link HTTP Header and Search Engine Indexing Headers
  const canonicalPath = url.pathname === '/' ? '/' : url.pathname.replace(/\/$/, '');
  const canonicalUrl = `https://kundanarvaana.in${canonicalPath}`;

  const headers = new Headers(response.headers);
  headers.set('Link', `<${canonicalUrl}>; rel="canonical"`);
  headers.set('X-Robots-Tag', 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1');
  headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  headers.set('X-Content-Type-Options', 'nosniff');

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: headers,
  });
}
