const nodemailer = require('nodemailer');

exports.handler = async (event, context) => {
    // 1. CORS Headers for Netlify
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    // 2. Handle preflight requests
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    // 3. Prevent non-POST methods
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ success: false, message: 'Method Not Allowed' })
        };
    }

    try {
        const data = JSON.parse(event.body);

        // 4. Honeypot check for bots
        if (data._honey) {
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({ success: true, message: 'Message sent successfully.' })
            };
        }

        // 5. Basic Validation
        if (!data.name || !data.email || !data.message) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ success: false, message: 'Please fill in all required fields.' })
            };
        }

        // Prevent header injection logic (though nodemailer is safe from this natively)
        if (/[\r\n]/.test(data.name) || /[\r\n]/.test(data.email)) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ success: false, message: 'Invalid characters detected.' })
            };
        }

        const ip_address = event.headers['client-ip'] || 'Unknown';
        const timestamp = new Date().toISOString();

        // 6. Hostinger SMTP Configuration
        const transporter = nodemailer.createTransport({
            host: 'smtp.hostinger.com',
            port: 465,
            secure: true, // true for port 465, false for other ports
            auth: {
                user: process.env.SMTP_USER || 'official@teanbrisstudio.in', 
                pass: process.env.SMTP_PASS // Need to set this in Netlify Environment Variables
            }
        });

        const subject = `New Contact Form Submission - ${data.service || 'General Inquiry'}`;
        const text = `You have received a new contact form submission.

=======================================
Name       : ${data.name}
Email      : ${data.email}
Phone      : ${data.phone || 'N/A'}
Capability : ${data.service || 'General Inquiry'}
=======================================

Message:
${data.message}

=======================================
Technical Details:
IP Address : ${ip_address}
Timestamp  : ${timestamp}
`;

        const mailOptions = {
            from: 'official@teanbrisstudio.in',
            to: 'official@teanbrisstudio.in',
            replyTo: data.email,
            subject: subject,
            text: text
        };

        // 7. Verify SMTP password exists
        if (!process.env.SMTP_PASS) {
            console.error("Missing SMTP_PASS environment variable in Netlify!");
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({
                    success: false,
                    message: 'Server configuration error. Contact administrator.'
                })
            };
        }

        // 8. Send Email
        await transporter.sendMail(mailOptions);

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ success: true, message: 'Message sent successfully. We will get back to you soon.' })
        };
    } catch (error) {
        console.error('Error processing contact form:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                success: false,
                message: 'Failed to send message. Please try again or email us directly at official@teanbrisstudio.in'
            })
        };
    }
};
