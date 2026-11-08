/* ============================================
   TEANBRIS STUDIO — AI Scheduled Health Check
   Netlify Scheduled Function — Runs every hour
   Triggers a full site scan via the ai-monitor function
   ============================================ */

const SITE_BASE = 'https://teanbrisstudio.in';

exports.handler = async (event) => {
    console.log('[AI Cron] Scheduled health check triggered at', new Date().toISOString());

    try {
        if (!process.env.MONITOR_SECRET) {
            throw new Error('MONITOR_SECRET environment variable is not configured');
        }
        // Call the ai-monitor function with site-check action
        const response = await fetch(`${SITE_BASE}/.netlify/functions/ai-monitor`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Monitor-Secret': process.env.MONITOR_SECRET
            },
            body: JSON.stringify({ action: 'site-check' })
        });

        const result = await response.json();
        if (!response.ok || !result.success) {
            throw new Error(result.error || `Health monitor returned ${response.status}`);
        }
        if (!result.stored) {
            throw new Error('Health scan completed, but its report was not persisted.');
        }
        console.log('[AI Cron] Health check complete:', result.report?.summary || 'done');

        return {
            statusCode: 200,
            body: JSON.stringify({
                success: true,
                stored: true,
                message: 'Scheduled health check complete',
                summary: result.report?.summary || 'Check completed',
                timestamp: new Date().toISOString()
            })
        };
    } catch (error) {
        console.error('[AI Cron] Scheduled check failed:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};
