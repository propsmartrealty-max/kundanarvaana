import https from 'https';

const domain = 'kundanarvaana.in';
const key = 'e8f49a21b76442658137cd219e5989e2';
const keyLocation = `https://${domain}/${key}.txt`;

const urlList = [
  `https://${domain}/`,
  `https://${domain}/kundan-arvaana-tower-balewadi`,
  `https://${domain}/kundan-arvaana-4bhk-residences-balewadi`,
  `https://${domain}/kundan-arvaana-price-cost-sheet-pune`,
  `https://${domain}/kundan-arvaana-baner-balewadi-real-estate-market`,
  `https://${domain}/kundan-arvaana-master-plan-floor-plans`,
  `https://${domain}/kundan-arvaana-sky-amenities-balewadi`,
  `https://${domain}/kundan-arvaana-gallery-elevation-balewadi`,
  `https://${domain}/kundan-arvaana-baner-balewadi-location`,
  `https://${domain}/kundan-arvaana-maharera-faq-balewadi`
];

async function dispatchIndexNow() {
  console.log("==================================================");
  console.log("ENTERPRISE INDEXING DISPATCH: KUNDAN ARVAANA");
  console.log("Target Domain: https://" + domain);
  console.log("==================================================");

  const payload = JSON.stringify({
    host: domain,
    key: key,
    keyLocation: keyLocation,
    urlList: urlList
  });

  const endpoints = [
    { host: 'api.indexnow.org', path: '/indexnow' },
    { host: 'www.bing.com', path: '/indexnow' },
    { host: 'yandex.com', path: '/indexnow' }
  ];

  for (const ep of endpoints) {
    try {
      await new Promise((resolve) => {
        const req = https.request({
          hostname: ep.host,
          port: 443,
          path: ep.path,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Length': Buffer.byteLength(payload)
          }
        }, (res) => {
          console.log(`[INDEXNOW] ${ep.host} -> HTTP Status: ${res.statusCode} ${res.statusMessage}`);
          resolve();
        });

        req.on('error', (e) => {
          console.error(`[INDEXNOW ERROR] ${ep.host}:`, e.message);
          resolve();
        });

        req.write(payload);
        req.end();
      });
    } catch (err) {
      console.error(`Exception pinging ${ep.host}:`, err.message);
    }
  }

  console.log("\nDispatched IndexNow to all major search engines.");
}

dispatchIndexNow();
