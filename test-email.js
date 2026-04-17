require('dotenv').config();
const { Resend } = require('resend');

console.log('--- RESEND EMAIL DEBUG DIAGNOSTIC ---');

const apiKey = process.env.RESEND_API_KEY;
if (!apiKey) {
    console.error('❌ RESEND_API_KEY is missing in your .env file!');
    process.exit(1);
}

const resend = new Resend(apiKey);
const fromEmail = process.env.EMAIL_USER || 'official@teanbrisstudio.in';
const toAdminEmail = process.env.ADMIN_EMAIL || 'official@teanbrisstudio.in';

console.log('Attempting to send a test email via Resend...');

resend.emails.send({
    from: `Teanbris Studio <${fromEmail}>`,
    to: [toAdminEmail],
    subject: 'Resend API Test',
    html: '<p>If you are receiving this, the Resend API configuration is working perfectly.</p>'
}).then(({ data, error }) => {
    if (error) {
        console.error('❌ SEND FAILED');
        console.error(error);
    } else {
        console.log('✅ SEND SUCCEEDED! Response:');
        console.log(data);
    }
}).catch(console.error);
