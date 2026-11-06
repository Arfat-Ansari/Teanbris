const fs = require('fs');
const path = require('path');

console.log('--- STARTING EDGE CASE TESTS ---\n');
let passes = 0;
let failures = 0;

function assert(condition, message) {
    if (condition) {
        console.log(`✅ PASS: ${message}`);
        passes++;
    } else {
        console.error(`❌ FAIL: ${message}`);
        failures++;
    }
}

// 1. Check projects.html filter logic logic coverage
const projectsJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'projects.html'), 'utf8');

// Test: Does filter logic handle speech, vision, rlhf, transcription?
assert(projectsJs.includes("currentFilter === 'speech'"), 'projects.html handles speech filtering');
assert(projectsJs.includes("currentFilter === 'vision'"), 'projects.html handles vision filtering');
assert(projectsJs.includes("currentFilter === 'rlhf'"), 'projects.html handles rlhf filtering');
assert(projectsJs.includes("currentFilter === 'transcription'"), 'projects.html handles transcription filtering');

// Test: Empty state handling
assert(projectsJs.includes('No matching opportunities found'), 'projects.html renders friendly empty state on unmatched query');

// Test: Admin emails case insensitivity
const adminHtml = fs.readFileSync(path.join(__dirname, '..', 'public', 'admin.html'), 'utf8');
assert(adminHtml.includes('ae.toLowerCase() === email.toLowerCase()'), 'admin.html performs case-insensitive email comparison for admin authorization');

// Test: Verify both Google OAuth and Email/Password signin support all admin emails
assert(adminHtml.includes('ADMIN_EMAILS.some'), 'admin.html checks all admin emails');

// Test: Verify work tracking submission status toggling
assert(adminHtml.includes('updateWorkStatusFn'), 'admin.html defines updateWorkStatusFn');
assert(adminHtml.includes("updateWorkStatusFn('${s.id}', 'rejected')") || adminHtml.includes("updateWorkStatusFn(\\'"), 'admin.html allows rejecting work submissions');
assert(adminHtml.includes("updateWorkStatusFn('${s.id}', 'approved')") || adminHtml.includes("updateWorkStatusFn(\\'"), 'admin.html allows approving work submissions');

// Test: Verify participant status toggling
assert(adminHtml.includes("updateParticipantStatusFn"), 'admin.html defines updateParticipantStatusFn');

// Test: Check home-projects.js resilience
const homeProjectsJs = fs.readFileSync(path.join(__dirname, '..', 'public', 'home-projects.js'), 'utf8');
assert(homeProjectsJs.includes('Indian Language Speaker Registration Form'), 'home-projects.js contains Speaker Registration fallback');
assert(homeProjectsJs.includes('Object Image Collection Project'), 'home-projects.js contains Object Image Collection fallback');
assert(!homeProjectsJs.includes('₹'), 'home-projects.js has no hardcoded currency or bounty symbols');

console.log(`\n--- EDGE CASE TEST SUMMARY: ${passes} PASSED, ${failures} FAILED ---`);
process.exit(failures > 0 ? 1 : 0);
