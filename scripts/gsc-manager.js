import fs from 'fs';
import https from 'https';
import crypto from 'crypto';

const keyFile = JSON.parse(fs.readFileSync('service-account.json', 'utf-8'));
const domain = 'sc-domain:kundanarvaana.in';

function createJWT(scope) {
  const header = { alg: 'RS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const claimSet = {
    iss: keyFile.client_email,
    scope: scope,
    aud: 'https://oauth2.googleapis.com/token',
    exp: now + 3600,
    iat: now
  };
  const b64 = (s) => Buffer.from(s).toString('base64url');
  const sigInput = b64(JSON.stringify(header)) + '.' + b64(JSON.stringify(claimSet));
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(sigInput);
  signer.end();
  return sigInput + '.' + signer.sign(keyFile.private_key, 'base64url');
}

async function getAccessToken() {
  const jwt = createJWT('https://www.googleapis.com/auth/webmasters');
  const postData = 'grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=' + jwt;
  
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
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        try {
          resolve(JSON.parse(d).access_token);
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

export async function submitSitemaps() {
  const token = await getAccessToken();
  const site = encodeURIComponent(domain);
  const sitemaps = [
    'https://kundanarvaana.in/sitemap.xml',
    'https://kundanarvaana.in/sitemap-index.xml',
    'https://kundanarvaana.in/sitemap-images.xml'
  ];

  console.log(`Submitting sitemaps for ${domain}...`);
  for (const sm of sitemaps) {
    const encSm = encodeURIComponent(sm);
    const res = await new Promise((resolve) => {
      const req = https.request({
        hostname: 'www.googleapis.com',
        port: 443,
        path: `/webmasters/v3/sites/${site}/sitemaps/${encSm}`,
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      }, (res) => {
        let d = '';
        res.on('data', c => d += c);
        res.on('end', () => resolve({ status: res.statusCode, body: d }));
      });
      req.end();
    });
    console.log(`[GSC SITEMAP] ${sm} -> ${res.status}`);
  }
}

export async function inspectUrl(url) {
  const token = await getAccessToken();
  const payload = JSON.stringify({
    inspectionUrl: url,
    siteUrl: domain
  });

  return new Promise((resolve) => {
    const req = https.request({
      hostname: 'searchconsole.googleapis.com',
      port: 443,
      path: '/v1/urlInspection/index:inspect',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      }
    }, (res) => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(d) }));
    });
    req.write(payload);
    req.end();
  });
}

async function main() {
  await submitSitemaps();
  console.log('\nInspecting homepage status...');
  const res = await inspectUrl('https://kundanarvaana.in/');
  console.log('Homepage Index Status:', res.data.inspectionResult.indexStatusResult.coverageState);
  console.log('Google Canonical:', res.data.inspectionResult.indexStatusResult.googleCanonical);
  console.log('User Canonical:', res.data.inspectionResult.indexStatusResult.userCanonical);
}

main();
