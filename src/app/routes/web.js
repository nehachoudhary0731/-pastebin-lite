const express = require('express');
const router = express.Router();
const PasteModel = require('../models/PasteModel');
const Validator = require('../../utils/validator');

// Home page with form
router.get('/', (req, res) => {
    res.render('index', { 
        title: 'Pastebin Lite',
        baseUrl: process.env.BASE_URL || `${req.protocol}://${req.get('host')}`
    });
});

// View paste page
router.get('/p/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        if (!id || id.length !== 10) {
            return res.status(404).render('404', { 
                title: 'Paste Not Found' 
            });
        }

        const paste = await PasteModel.getPasteById(id, req);
        
        if (!paste) {
            return res.status(404).render('404', { 
                title: 'Paste Not Found',
                message: 'This paste may have expired or reached its view limit.'
            });
        }

        // Sanitize content for HTML display
        const sanitizedContent = Validator.sanitizeContent(paste.content);
        
        res.render('paste', {
            title: 'Paste View',
            content: sanitizedContent,
            pasteId: paste.id,
            viewCount: paste.view_count,
            maxViews: paste.max_views,
            expiresAt: paste.expires_at,
            remainingViews: paste.max_views ? paste.max_views - paste.view_count : null
        });
    } catch (error) {
        console.error('View paste error:', error);
        res.status(500).render('error', {
            title: 'Error',
            message: 'Something went wrong. Please try again.'
        });
    }
});

module.exports = router;