// Netlify Serverless Function — Health Check
exports.handler = async () => ({
    statusCode: 200,
    body: JSON.stringify({
        status: 'ok',
        message: 'Teanbris Studio API is running on Netlify',
        email_configured: Boolean(process.env.RESEND_API_KEY),
        server_time: new Date().toISOString()
    })
});
