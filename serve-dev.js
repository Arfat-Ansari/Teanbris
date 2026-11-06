const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

let PORT = parseInt(process.env.PORT, 10) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOAD_DIR = path.join(PUBLIC_DIR, 'uploads');

if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.xml': 'application/xml',
  '.txt': 'text/plain',
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.zip': 'application/zip'
};

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=UTF-8',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function safeFileName(originalName) {
  const base = path.basename(String(originalName || 'file')).replace(/[^\w.\-]+/g, '_');
  const id = crypto.randomBytes(6).toString('hex');
  return `${Date.now()}_${id}_${base || 'file'}`;
}

function parseMultipart(buffer, contentType) {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || '');
  if (!match) return null;
  const boundary = Buffer.from(`--${(match[1] || match[2]).trim()}`);
  const parts = [];
  let start = buffer.indexOf(boundary);
  while (start !== -1) {
    const next = buffer.indexOf(boundary, start + boundary.length);
    if (next === -1) break;
    const chunk = buffer.slice(start + boundary.length, next);
    // strip leading CRLF and trailing CRLF
    let body = chunk;
    if (body.slice(0, 2).toString() === '\r\n') body = body.slice(2);
    if (body.slice(-2).toString() === '\r\n') body = body.slice(0, -2);
    const headerEnd = body.indexOf('\r\n\r\n');
    if (headerEnd !== -1) {
      const headerText = body.slice(0, headerEnd).toString('utf8');
      const content = body.slice(headerEnd + 4);
      const nameMatch = /name="([^"]+)"/i.exec(headerText);
      const fileMatch = /filename="([^"]*)"/i.exec(headerText);
      parts.push({
        name: nameMatch ? nameMatch[1] : '',
        filename: fileMatch ? fileMatch[1] : null,
        data: content
      });
    }
    start = next;
  }
  return parts;
}

function readBody(req, limitBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limitBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function handleDriveUpload(req, res) {
  try {
    const auth = String(req.headers.authorization || '');
    if (!auth.toLowerCase().startsWith('bearer ')) {
      return sendJson(res, 401, { error: 'Missing Authorization bearer token' });
    }
    const raw = await readBody(req, 650 * 1024 * 1024);
    const parts = parseMultipart(raw, req.headers['content-type']);
    if (!parts || !parts.length) {
      return sendJson(res, 400, { error: 'Invalid multipart body' });
    }
    const filePart = parts.find((p) => p.filename);
    if (!filePart || !filePart.data.length) {
      return sendJson(res, 400, { error: 'No file field found' });
    }
    const fileName = safeFileName(filePart.filename);
    const outPath = path.join(UPLOAD_DIR, fileName);
    fs.writeFileSync(outPath, filePart.data);
    const fields = {};
    parts.forEach((p) => {
      if (!p.filename) fields[p.name] = p.data.toString('utf8');
    });
    const publicUrl = `/uploads/${fileName}`;
    return sendJson(res, 200, {
      id: fileName,
      name: filePart.filename,
      link: publicUrl,
      url: publicUrl,
      size: filePart.data.length,
      docType: fields.docType || '',
      projectName: fields.projectName || ''
    });
  } catch (err) {
    return sendJson(res, 500, { error: err.message || 'Upload failed' });
  }
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS, POST');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  let reqPath = decodeURIComponent(req.url.split('?')[0]);

  if (req.method === 'POST' && reqPath === '/api/drive/upload') {
    await handleDriveUpload(req, res);
    return;
  }

  if (req.method === 'GET' && (reqPath === '/api/health' || reqPath === '/health')) {
    sendJson(res, 200, { status: 'ok', server: 'serve-dev', port: PORT });
    return;
  }

  if (req.method === 'POST' && reqPath === '/api/contact') {
    try {
      const raw = await readBody(req, 2 * 1024 * 1024);
      const data = JSON.parse(raw.toString('utf8') || '{}');
      if (!data.name || !data.email || !data.message) {
        return sendJson(res, 400, { success: false, message: 'Please fill in all required fields.' });
      }
      const messagesFile = path.join(__dirname, 'messages.json');
      let list = [];
      try {
        if (fs.existsSync(messagesFile)) list = JSON.parse(fs.readFileSync(messagesFile, 'utf8'));
        if (!Array.isArray(list)) list = [];
      } catch (_) { list = []; }
      list.push({
        name: String(data.name).slice(0, 120),
        email: String(data.email).slice(0, 120),
        phone: String(data.phone || '').slice(0, 40),
        service: String(data.service || '').slice(0, 120),
        message: String(data.message).slice(0, 4000),
        submittedAt: new Date().toISOString(),
        source: 'local-dev'
      });
      fs.writeFileSync(messagesFile, JSON.stringify(list, null, 2), 'utf8');
      return sendJson(res, 200, {
        success: true,
        message: 'Message received (local dev). Our team will review it shortly.'
      });
    } catch (err) {
      return sendJson(res, 500, { success: false, message: err.message || 'Contact failed' });
    }
  }

  if (reqPath === '/' || reqPath === '') reqPath = '/index.html';

  // Platform route aliases
  if (reqPath === '/account' || reqPath === '/dashboard' || reqPath === '/portal') {
    reqPath = '/portal.html';
  } else if (reqPath === '/vendor' || reqPath === '/vendor-login') {
    reqPath = '/auth.html';
  } else if (reqPath === '/vendor-dashboard') {
    reqPath = '/portal.html';
  } else if (reqPath === '/vendor-projects') {
    reqPath = '/account/dashboard/projects.html';
  } else if (reqPath === '/vendor-my-projects') {
    reqPath = '/account/dashboard/my-projects.html';
  } else if (reqPath === '/vendor-submit-work') {
    reqPath = '/account/dashboard/submit-work.html';
  } else if (reqPath === '/vendor-messages') {
    reqPath = '/account/dashboard/messages.html';
  } else if (reqPath === '/vendor-profile') {
    reqPath = '/account/dashboard/profile.html';
  } else if (reqPath === '/account/dashboard' || reqPath === '/account/dashboard/') {
    reqPath = '/account/dashboard/index.html';
  } else if (/^\/account\/dashboard\/[a-z0-9-]+$/i.test(reqPath)) {
    reqPath += '.html';
  } else if (reqPath === '/admin') {
    reqPath = '/admin.html';
  } else if (reqPath === '/projects') {
    reqPath = '/projects.html';
  } else if (reqPath === '/about') {
    reqPath = '/about.html';
  } else if (reqPath === '/services') {
    reqPath = '/services.html';
  } else if (reqPath === '/ai-data-services') {
    reqPath = '/ai-data-services.html';
  } else if (reqPath === '/contact') {
    reqPath = '/contact.html';
  } else if (reqPath === '/auth' || reqPath === '/login') {
    reqPath = '/auth.html';
  }

  let filePath = path.resolve(PUBLIC_DIR, "." + reqPath);

  // Prevent path traversal
  if (!filePath.startsWith(path.resolve(PUBLIC_DIR))) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath)) {
    if (fs.existsSync(filePath + '.html')) {
      filePath = filePath + '.html';
    } else if (fs.existsSync(path.join(filePath, 'index.html'))) {
      filePath = path.join(filePath, 'index.html');
    }
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=UTF-8' });
    res.end('<h1>404 - Not Found</h1><p>The requested file does not exist.</p>');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const stat = fs.statSync(filePath);

  const range = req.headers.range;
  if (range && (ext === '.mp4' || ext === '.webm')) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
    const chunksize = (end - start) + 1;

    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${end}/${stat.size}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunksize,
      'Content-Type': contentType
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const file = fs.createReadStream(filePath, { start, end });
    file.pipe(res);
  } else {
    res.writeHead(200, {
      'Content-Length': stat.size,
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes'
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(filePath).pipe(res);
  }
});

function startServer(port) {
  server.listen(port, () => {
    console.log(`\n======================================================`);
    console.log(`Teanbris Studio (Main Platform) running at:`);
    console.log(`   Local:   http://localhost:${port}`);
    console.log(`   Portal:  http://localhost:${port}/portal.html`);
    console.log(`   Admin:   http://localhost:${port}/admin.html`);
    console.log(`   About:   http://localhost:${port}/about`);
    console.log(`   Upload:  POST /api/drive/upload (local storage)`);
    console.log(`======================================================\n`);
  });
}

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.warn(`[WARN] Port ${PORT} is already assigned/in use. Automatically trying port ${PORT + 1}...`);
    PORT++;
    setTimeout(() => startServer(PORT), 200);
  } else {
    console.error('[ERROR] Server error:', err);
    process.exit(1);
  }
});

startServer(PORT);
