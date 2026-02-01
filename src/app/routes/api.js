const express = require('express');
const router = express.Router();
const PasteController = require('../controllers/PasteController');
const HealthController = require('../controllers/HealthController');

// Health check endpoint
router.get('/healthz', HealthController.healthCheck.bind(HealthController));

// Create a new paste
router.post('/pastes', PasteController.createPaste.bind(PasteController));

// Get paste by ID (JSON)
router.get('/pastes/:id', PasteController.getPaste.bind(PasteController));

module.exports = router;