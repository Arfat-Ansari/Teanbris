/**
 * Teanbris Studio E2E Testing Suite - Shared Test Helpers
 * Zero external dependencies - pure Node.js v18+
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert');

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';
const ROOT_DIR = path.resolve(__dirname, '../..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const MIRROR_PUBLIC_DIR = path.join(ROOT_DIR, 'teanbris-studio-main', 'public');

class TestSuite {
  constructor(suiteName) {
    this.suiteName = suiteName;
    this.tests = [];
    this.passed = 0;
    this.failed = 0;
    this.pending = 0;
    this.startTime = 0;
  }

  /**
   * Register a test
   * @param {string} name Test description
   * @param {Function} fn Test implementation (async or sync)
   * @param {Object} options { milestone: 'M1'|'M2'|'M3'|'M4'|'Baseline', tier: 1|2|3|4 }
   */
  test(name, fn, options = {}) {
    this.tests.push({
      name,
      fn,
      milestone: options.milestone || 'Baseline',
      tier: options.tier || 1
    });
  }

  async run(filterOptions = {}) {
    const { milestoneFilter, tierFilter, grep } = filterOptions;
    this.startTime = Date.now();
    console.log(`\n======================================================`);
    console.log(`Running Suite: ${this.suiteName}`);
    console.log(`Base URL: ${BASE_URL}`);
    console.log(`======================================================\n`);

    for (const t of this.tests) {
      if (milestoneFilter && t.milestone.toLowerCase() !== milestoneFilter.toLowerCase()) {
        continue;
      }
      if (tierFilter && t.tier !== Number(tierFilter)) {
        continue;
      }
      if (grep && !t.name.toLowerCase().includes(grep.toLowerCase())) {
        continue;
      }

      const label = `[${t.milestone}] [T${t.tier}] ${t.name}`;
      try {
        await t.fn();
        this.passed++;
        console.log(`  ✓ PASS: ${label}`);
      } catch (err) {
        // If the error message notes that a milestone asset is not yet created, distinguish it clearly
        const isMilestonePending = err.isPending || err.message.includes('Pending Milestone') || (t.milestone !== 'Baseline' && err.code === 'ENOENT');
        if (isMilestonePending) {
          this.pending++;
          console.log(`  ○ PENDING [${t.milestone}]: ${label}`);
          console.log(`    Reason: ${err.message}`);
        } else {
          this.failed++;
          console.error(`  ✗ FAIL: ${label}`);
          console.error(`    Error: ${err.message}`);
        }
      }
    }

    const duration = ((Date.now() - this.startTime) / 1000).toFixed(2);
    console.log(`\n------------------------------------------------------`);
    console.log(`Suite Summary: ${this.suiteName}`);
    console.log(`Passed:  ${this.passed}`);
    console.log(`Pending: ${this.pending} (Awaiting milestone completion)`);
    console.log(`Failed:  ${this.failed}`);
    console.log(`Total:   ${this.passed + this.pending + this.failed}`);
    console.log(`Time:    ${duration}s`);
    console.log(`------------------------------------------------------\n`);

    return {
      suite: this.suiteName,
      passed: this.passed,
      pending: this.pending,
      failed: this.failed,
      total: this.passed + this.pending + this.failed,
      duration
    };
  }
}

/**
 * Fetch helper for HTTP testing against local server
 */
function fetchHttp(urlPath, options = {}) {
  return new Promise((resolve, reject) => {
    const fullUrl = new URL(urlPath, BASE_URL);
    const reqOptions = {
      method: options.method || 'GET',
      headers: options.headers || {},
      timeout: options.timeout || 5000
    };

    const req = http.request(fullUrl, reqOptions, (res) => {
      const chunks = [];
      res.on('data', (chunk) => chunks.push(chunk));
      res.on('end', () => {
        const bodyBuffer = Buffer.concat(chunks);
        const bodyText = bodyBuffer.toString('utf8');
        let bodyJson = null;
        try {
          bodyJson = JSON.parse(bodyText);
        } catch (_) {}

        resolve({
          status: res.statusCode,
          statusText: res.statusMessage,
          headers: res.headers,
          buffer: bodyBuffer,
          text: bodyText,
          json: bodyJson
        });
      });
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error(`HTTP request timeout after ${reqOptions.timeout}ms for ${fullUrl.href}`));
    });

    if (options.body) {
      if (Buffer.isBuffer(options.body)) {
        req.write(options.body);
      } else if (typeof options.body === 'object') {
        req.setHeader('Content-Type', 'application/json');
        req.write(JSON.stringify(options.body));
      } else {
        req.write(String(options.body));
      }
    }

    req.end();
  });
}

/**
 * Helper to read local file from public dir
 */
function readPublicFile(relPath) {
  const fullPath = path.join(PUBLIC_DIR, relPath);
  if (!fs.existsSync(fullPath)) {
    const err = new Error(`File does not exist: ${fullPath}`);
    err.code = 'ENOENT';
    throw err;
  }
  return fs.readFileSync(fullPath);
}

/**
 * Helper to check local file existence
 */
function publicFileExists(relPath) {
  return fs.existsSync(path.join(PUBLIC_DIR, relPath));
}

/**
 * Helper to check mirror file existence
 */
function mirrorFileExists(relPath) {
  return fs.existsSync(path.join(MIRROR_PUBLIC_DIR, relPath));
}

/**
 * Helper to read mirror file
 */
function readMirrorFile(relPath) {
  const fullPath = path.join(MIRROR_PUBLIC_DIR, relPath);
  if (!fs.existsSync(fullPath)) {
    const err = new Error(`Mirror file does not exist: ${fullPath}`);
    err.code = 'ENOENT';
    throw err;
  }
  return fs.readFileSync(fullPath);
}

/**
 * WebP header validator
 * WebP files start with 'RIFF' at 0..3, and 'WEVP' at 8..11
 */
function isValidWebP(buffer) {
  if (!buffer || buffer.length < 12) return false;
  const riff = buffer.slice(0, 4).toString('ascii');
  const webp = buffer.slice(8, 12).toString('ascii');
  return riff === 'RIFF' && webp === 'WEBP';
}

/**
 * GLB header validator
 * GLB files start with magic number 0x46546C67 (ASCII: 'glTF')
 */
function isValidGLB(buffer) {
  if (!buffer || buffer.length < 12) return false;
  const magic = buffer.slice(0, 4).toString('ascii');
  return magic === 'glTF';
}

/**
 * Extract visible text from HTML string by removing comments, script, and style tags
 */
function extractVisibleText(html) {
  let cleaned = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ');
  return cleaned;
}

/**
 * Mark a pending test expectation for an upcoming milestone
 */
function pendingMilestone(milestone, message) {
  const err = new Error(`[Pending Milestone ${milestone}] ${message}`);
  err.isPending = true;
  return err;
}

module.exports = {
  TestSuite,
  fetchHttp,
  readPublicFile,
  publicFileExists,
  mirrorFileExists,
  readMirrorFile,
  isValidWebP,
  isValidGLB,
  extractVisibleText,
  pendingMilestone,
  BASE_URL,
  ROOT_DIR,
  PUBLIC_DIR,
  MIRROR_PUBLIC_DIR
};
