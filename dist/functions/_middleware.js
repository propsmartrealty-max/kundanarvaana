// ==============================================================================
// ENTERPRISE-GRADE CLOUDFLARE EDGE MIDDLEWARE: KUNDAN ARVAANA (kundanarvaana.in)
// High-Frequency Search Engine Indexing, Canonical Enforcement & Edge Security
// ==============================================================================

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const hostname = url.hostname.toLowerCase();
  let pathname = url.pathname;
  let hasRedirect = false;

  // 1. HOST NORMALIZATION: Force Apex Canonical (https://kundanarvaana.in)
  // Consolidates all www, staging pages.dev, github.io, and unencrypted HTTP
  if (hostname === 'www.kundanarvaana.in' || hostname.endsWith('.pages.dev') || hostname.endsWith('.github.io')) {
    url.hostname = 'kundanarvaana.in';
    url.protocol = 'https:';
    hasRedirect = true;
  }

  if (url.protocol === 'http:') {
    url.protocol = 'https:';
    hasRedirect = true;
  }

  // 2. PATH NORMALIZATION: Eliminate Duplicate Variations for Googlebot
  // (a) Remove /index.html and /index.php
  if (pathname === '/index.html' || pathname === '/index.php') {
    url.pathname = '/';
    pathname = '/';
    hasRedirect = true;
  }

  // (b) Clean extension: /kundan-arvaana-xyz.html -> /kundan-arvaana-xyz
  if (pathname.startsWith('/kundan-arvaana-') && pathname.endsWith('.html')) {
    url.pathname = pathname.replace(/\.html$/, '');
    pathname = url.pathname;
    hasRedirect = true;
  }

  // (c) Trailing slash normalization for SEO subroutes (e.g. /kundan-arvaana-xyz/ -> /kundan-arvaana-xyz)
  if (pathname !== '/' && pathname.endsWith('/') && !pathname.includes('.')) {
    url.pathname = pathname.slice(0, -1);
    pathname = url.pathname;
    hasRedirect = true;
  }

  // (d) Lowercase path enforcement (prevent case duplication in Google index)
  if (pathname !== pathname.toLowerCase() && !pathname.startsWith('/assets/')) {
    url.pathname = pathname.toLowerCase();
    pathname = url.pathname;
    hasRedirect = true;
  }

  // Execute 301 Permanent Redirect if any normalization rule matched
  if (hasRedirect) {
    return Response.redirect(url.toString(), 301);
  }

  // 3. EXECUTE UPSTREAM REQUEST
  const response = await context.next();

  // 4. ENTERPRISE EDGE HEADERS INJECTION
  const newHeaders = new Headers(response.headers);
  const userAgent = (context.request.headers.get('user-agent') || '').toLowerCase();
  const isSearchBot = /googlebot|bingbot|applebot|duckduckbot|yandexbot|baiduspider|slurp|facebookexternalhit|twitterbot|whatsapp|linkedinbot/i.test(userAgent);
  const isAIBot = /gptbot|chatgpt|perplexitybot|anthropic|claude-web|google-extended|cohere-ai|amazonbot/i.test(userAgent);

  // Compute precise Canonical URL
  const canonicalCleanPath = pathname === '/' ? '/' : pathname.replace(/\/$/, '');
  const canonicalUrl = `https://kundanarvaana.in${canonicalCleanPath}`;

  // Link rel="canonical" & AI Context HTTP Headers (Recognized by Googlebot, Bingbot, Perplexity & LLMs)
  if (!pathname.startsWith('/assets/')) {
    newHeaders.set('Link', `<${canonicalUrl}>; rel="canonical", <https://kundanarvaana.in/llms.txt>; rel="ai-context", <https://kundanarvaana.in/ai-context.json>; rel="alternate"; type="application/ld+json"`);
    newHeaders.set('X-Robots-Tag', 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1');
    newHeaders.set('X-AI-Context', 'https://kundanarvaana.in/llms.txt');
  }

  // Enterprise Security & Anti-Spoofing Headers
  newHeaders.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  newHeaders.set('X-Content-Type-Options', 'nosniff');
  newHeaders.set('X-Frame-Options', 'SAMEORIGIN');
  newHeaders.set('X-XSS-Protection', '1; mode=block');
  newHeaders.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  newHeaders.set('Permissions-Policy', 'accelerometer=(), camera=(), geolocation=(self), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=()');

  // Dynamic Cache Orchestration
  if (pathname.startsWith('/assets/')) {
    // Immutable Cache for Versioned Hashed Assets
    newHeaders.set('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (pathname.endsWith('.xml') || pathname.endsWith('.txt') || pathname.endsWith('.json')) {
    // 1-Hour Stale-While-Revalidate Cache for Sitemaps, Feeds & Robots
    newHeaders.set('Cache-Control', 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400');
    newHeaders.set('Access-Control-Allow-Origin', '*');
  } else {
    // Immediate Freshness for HTML: Googlebot and Users Always Receive Latest SSG Content
    newHeaders.set('Cache-Control', 'public, max-age=0, must-revalidate');
  }

  // Crawler Optimization Tags
  if (isSearchBot || isAIBot) {
    newHeaders.set('X-Crawler-Handshake', 'authorized-verified');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers: newHeaders,
  });
}
