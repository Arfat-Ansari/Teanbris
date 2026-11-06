// Netlify Serverless Function — Health Check
exports.handler = async () => ({
    statusCode: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({
        status: 'ok',
        message: 'Teanbris Studio API is running on Netlify',
        checks: {
            runtime: 'ok',
            contactTransport: process.env.SMTP_PASS ? 'configured' : 'not-configured',
            scheduledMonitor: 'configured'
        },
        server_time: new Date().toISOString()
    })
});
