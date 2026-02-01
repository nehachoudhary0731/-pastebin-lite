const PasteModel = require('../models/PasteModel');

class HealthController {
    async healthCheck(req, res) {
        try {
            // Check database connectivity
            const dbHealthy = await PasteModel.healthCheck();
            
            if (!dbHealthy) {
                return res.status(503).json({ 
                    ok: false, 
                    error: 'Database unavailable' 
                });
            }

            return res.status(200).json({ 
                ok: true,
                timestamp: new Date().toISOString(),
                environment: process.env.NODE_ENV || 'development'
            });
        } catch (error) {
            return res.status(503).json({ 
                ok: false, 
                error: 'Service unavailable' 
            });
        }
    }
}

module.exports = new HealthController();