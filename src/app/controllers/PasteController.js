const PasteModel = require('../models/PasteModel');
const Validator = require('../../utils/validator');
const TimeUtils = require('../../utils/timeUtils');

class PasteController {
    async createPaste(req, res) {
        try {
            // Validate input
            const errors = Validator.validatePasteCreation(req.body);
            if (errors.length > 0) {
                return res.status(400).json({
                    error: 'Validation failed',
                    details: errors
                });
            }

            // Create paste
            const paste = await PasteModel.createPaste(req.body, req);
            
            // Build response URL
            const baseUrl = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
            const url = `${baseUrl}/p/${paste.id}`;

            return res.status(201).json({
                id: paste.id,
                url: url,
                expires_at: TimeUtils.formatForDisplay(paste.expires_at)
            });
        } catch (error) {
            console.error('Create paste error:', error);
            return res.status(500).json({
                error: 'Failed to create paste'
            });
        }
    }

    async getPaste(req, res) {
        try {
            const { id } = req.params;
            
            // Validate ID format
            if (!id || id.length !== 10) {
                return res.status(404).json({ error: 'Paste not found' });
            }

            const paste = await PasteModel.getPasteById(id, req);
            
            if (!paste) {
                return res.status(404).json({ error: 'Paste not found or expired' });
            }

            // Calculate remaining views
            const remaining_views = paste.max_views 
                ? paste.max_views - paste.view_count
                : null;

            return res.status(200).json({
                content: paste.content,
                remaining_views: remaining_views,
                expires_at: TimeUtils.formatForDisplay(paste.expires_at),
                view_count: paste.view_count
            });
        } catch (error) {
            console.error('Get paste error:', error);
            return res.status(500).json({
                error: 'Failed to retrieve paste'
            });
        }
    }
}

module.exports = new PasteController();