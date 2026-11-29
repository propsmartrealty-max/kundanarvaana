import fs from 'fs';
import https from 'https';
import crypto from 'crypto';

const keyFile = JSON.parse(fs.readFileSync('service-account.json', 'utf-8'));

const urls = [
  "https://kundanarvaana.in/",
  "https://kundanarvaana.in/kundan-arvaana-tower-balewadi",
  "https://kundanarvaana.in/kundan-arvaana-4bhk-residences-balewadi",
  "https://kundanarvaana.in/kundan-arvaana-price-cost-sheet-pune",
  "https://kundanarvaana.in/kundan-arvaana-baner-balewadi-real-estate-market",
  "https://kundanarvaana.in/kundan-arvaana-master-plan-floor-plans",
  "https://kundanarvaana.in/kundan-arvaana-sky-amenities-balewadi",
  "https://kundanarvaana.in/kundan-arvaana-gallery-elevation-balewadi",
  "https://kundanarvaana.in/kundan-arvaana-baner-balewadi-location",
  "https://kundanarvaana.in/kundan-arvaana-maharera-faq-balewadi"
];

function createJWT(scope) {
  const header = {
    alg: 'RS256',
    typ: 'JWT'
  };

  const now = Math.floor(Date.now() / 1000);
  const claimSet = {
    iss: keyFile.client_email,
    scope: scope,
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now
  };

  const base64UrlEncode = (str) => Buffer.from(str).toString('base64url');

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedClaimSet = base64UrlEncode(JSON.stringify(claimSet));
  const signatureInput = `${encodedHeader}.${encodedClaimSet}`;

  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signatureInput);
  signer.end();
  const signature = signer.sign(keyFile.private_key, 'base64url');

  return `${signatureInput}.${signature}`;
}

async function getAccessToken(scope) {
  const jwt = createJWT(scope);
  const postData = `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`;

  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: 'oauth2.googleapis.com',
      port: 443,
      path: '/token',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': Buffer.byteLength(postData)
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.access_token) {
            resolve(json.access_token);
          } else {
            reject(new Error(`OAuth Error: ${data}`));
          }
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.write(postData);
    req.end();
  });
}

async function publishUrl(token, url) {
  const payload = JSON.stringify({
    url: url,
    type: 'URL_UPDATED'
  });

  return new Promise((resolve) => {
    const req = https.request({
      hostname: 'indexing.googleapis.com',
      port: 443,
      path: '/v3/urlNotifications:publish',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload),
        'Authorization': `Bearer ${token}`
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({ status: res.statusCode, data });
      });
    });

    req.on('error', (err) => {
      resolve({ status: 500, data: err.message });
    });

    req.write(payload);
    req.end();
  });
}

async function submitSitemap(token, siteUrl, sitemapUrl) {
  const encodedSite = encodeURIComponent(siteUrl);
  const encodedSitemap = encodeURIComponent(sitemapUrl);
  
  return new Promise((resolve) => {
    const req = https.request({
      hostname: 'www.googleapis.com',
      port: 443,
      path: `/webmasters/v3/sites/${encodedSite}/sitemaps/${encodedSitemap}`,
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        resolve({ status: res.statusCode, data });
      });
    });

    req.on('error', (err) => {
      resolve({ status: 500, data: err.message });
    });

    req.end();
  });
}

async function run() {
  console.log("==========================================================");
  console.log("GOOGLE ENTERPRISE INDEXING API DISPATCH");
  console.log("Service Account:", keyFile.client_email);
  console.log("Project ID:", keyFile.project_id);
  console.log("==========================================================");

  // 1. Test OAuth token generation
  let token;
  try {
    token = await getAccessToken('https://www.googleapis.com/auth/indexing https://www.googleapis.com/auth/webmasters');
    console.log("✓ Successfully obtained Google OAuth 2.0 Bearer Token.");
  } catch (err) {
    console.error("✗ Failed to obtain Google OAuth token:", err.message);
    return;
  }

  // 2. Submit Sitemaps via Webmasters API
  console.log("\n--- Submitting Sitemaps to Google Search Console API ---");
  const sitemaps = [
    'https://kundanarvaana.in/sitemap.xml',
    'https://kundanarvaana.in/sitemap-index.xml',
    'https://kundanarvaana.in/sitemap-images.xml'
  ];

  for (const sm of sitemaps) {
    const res = await submitSitemap(token, 'https://kundanarvaana.in/', sm);
    console.log(`[SITEMAP] ${sm} -> HTTP Status: ${res.status}`);
    if (res.status >= 400) {
      console.log(`  Details: ${res.data}`);
    }
  }

  // 3. Dispatch URLs to Google Indexing API
  console.log("\n--- Dispatching Real-Time Crawl Requests to Google Indexing API ---");
  for (const url of urls) {
    const res = await publishUrl(token, url);
    console.log(`[INDEXING] ${url} -> HTTP Status: ${res.status}`);
    if (res.status >= 400) {
      console.log(`  Details: ${res.data}`);
    }
  }

  console.log("\n==========================================================");
  console.log("Google Indexing API Routine Completed.");
  console.log("==========================================================");
}

run();
