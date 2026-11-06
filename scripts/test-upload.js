// Test /api/drive/upload multipart upload
const http = require('http');
const fs = require('fs');
const path = require('path');

const boundary = '----TeanbrisTestBoundary7MA4YWxkTrZu0gW';
const fileContent = 'Teanbris upload smoke test\n';
const payload = Buffer.concat([
  Buffer.from(`--${boundary}\r\n`),
  Buffer.from('Content-Disposition: form-data; name="projectName"\r\n\r\nSmokeTest\r\n'),
  Buffer.from(`--${boundary}\r\n`),
  Buffer.from('Content-Disposition: form-data; name="docType"\r\n\r\nCVs\r\n'),
  Buffer.from(`--${boundary}\r\n`),
  Buffer.from('Content-Disposition: form-data; name="file"; filename="smoke-test.txt"\r\n'),
  Buffer.from('Content-Type: text/plain\r\n\r\n'),
  Buffer.from(fileContent),
  Buffer.from(`\r\n--${boundary}--\r\n`)
]);

const req = http.request({
  host: 'localhost',
  port: 3000,
  path: '/api/drive/upload',
  method: 'POST',
  headers: {
    'Content-Type': `multipart/form-data; boundary=${boundary}`,
    'Authorization': 'Bearer test-token',
    'Content-Length': payload.length
  }
}, (res) => {
  let data = '';
  res.on('data', (c) => (data += c));
  res.on('end', () => {
    console.log('status', res.statusCode);
    console.log('body', data);
    try {
      const j = JSON.parse(data);
      if (j.link) {
        http.get({ host: 'localhost', port: 3000, path: j.link }, (r2) => {
          let b = '';
          r2.on('data', (c) => (b += c));
          r2.on('end', () => {
            console.log('GET upload', r2.statusCode, JSON.stringify(b));
          });
        });
      }
    } catch (e) {}
  });
});
req.on('error', (e) => console.error('ERR', e.message));
req.write(payload);
req.end();
