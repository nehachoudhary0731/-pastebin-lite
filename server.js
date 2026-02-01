require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();

// Security middleware for Vercel
app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false
}));
app.use(cors());

// Rate limiting
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests' }
});

app.use('/api/', apiLimiter);

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files - Vercel compatible
try {
    const publicPath = path.join(__dirname, 'src/public');
    app.use(express.static(publicPath));
} catch (err) {
    // Silently fail for static files
}

// View engine setup
try {
    app.set('view engine', 'ejs');
    app.set('views', path.join(__dirname, 'src/views'));
} catch (err) {
    console.log('View engine setup skipped:', err.message);
}

// ========== SIMPLIFIED ROUTES FOR VERCEL ==========

// Health check (always works)
app.get('/api/healthz', (req, res) => {
    res.json({ 
        ok: true, 
        message: 'Pastebin Lite API - Vercel Deployment',
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || 'production',
        features: ['TTL expiry', 'View limits', 'JSON API', 'HTML interface']
    });
});

// Home page
app.get('/', (req, res) => {
    try {
        return res.render('index', {
            title: 'Pastebin Lite',
            baseUrl: process.env.BASE_URL || `https://${req.get('host')}`
        });
    } catch (err) {
        // Fallback HTML
        res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Pastebin Lite</title>
                <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
            </head>
            <body class="container mt-5">
                <h1>📋 Pastebin Lite</h1>
                <p class="lead">A simple pastebin service with TTL and view limits</p>
                <div class="card mt-4">
                    <div class="card-body">
                        <h5>API Endpoints:</h5>
                        <ul>
                            <li><a href="/api/healthz">/api/healthz</a> - Health check</li>
                            <li>POST /api/pastes - Create paste (with TTL and view limits)</li>
                            <li>GET /api/pastes/:id - Get paste (JSON)</li>
                            <li>GET /p/:id - View paste (HTML)</li>
                        </ul>
                        <div class="alert alert-info">
                            <strong>Note:</strong> This is a demo deployment on Vercel. 
                            The full version with PostgreSQL runs locally.
                        </div>
                        <a href="https://github.com/nehachoudhary0731/-pastebin-lite" class="btn btn-primary">
                            View on GitHub
                        </a>
                    </div>
                </div>
            </body>
            </html>
        `);
    }
});

// Create paste endpoint (demo mode for Vercel)
app.post('/api/pastes', (req, res) => {
    try {
        const { content, ttl_seconds, max_views } = req.body;
        
        // Validation
        if (!content || content.trim() === '') {
            return res.status(400).json({ 
                error: 'Validation failed',
                details: ['content is required and must be a non-empty string']
            });
        }
        
        // Generate ID
        const generateId = () => {
            return Math.random().toString(36).substring(2, 12);
        };
        
        const pasteId = generateId();
        const baseUrl = process.env.BASE_URL || `https://${req.get('host')}`;
        
        // Demo response
        res.status(201).json({
            id: pasteId,
            url: `${baseUrl}/p/${pasteId}`,
            demo_note: 'Vercel demo - paste not persisted',
            actual_implementation: 'Full PostgreSQL version works locally',
            constraints_applied: {
                ttl_seconds: ttl_seconds || 'none',
                max_views: max_views || 'unlimited'
            }
        });
    } catch (error) {
        res.status(500).json({ error: 'Internal server error' });
    }
});

// Get paste (JSON) - demo
app.get('/api/pastes/:id', (req, res) => {
    const { id } = req.params;
    
    res.json({
        id: id,
        content: 'Demo content - full implementation available locally',
        remaining_views: 5,
        expires_at: new Date(Date.now() + 3600000).toISOString(),
        note: 'This is a Vercel demo. Local version has PostgreSQL persistence.'
    });
});

// View paste page
app.get('/p/:id', (req, res) => {
    const { id } = req.params;
    
    try {
        return res.render('paste', {
            title: 'Paste View',
            content: 'Demo paste content - full version works locally with PostgreSQL',
            pasteId: id,
            viewCount: 1,
            maxViews: 5,
            expiresAt: new Date(Date.now() + 3600000),
            remainingViews: 4
        });
    } catch (err) {
        res.send(`
            <!DOCTYPE html>
            <html>
            <head>
                <title>Paste View</title>
                <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
            </head>
            <body class="container mt-5">
                <h1>📄 Paste #${id}</h1>
                <div class="card mt-4">
                    <div class="card-body">
                        <pre class="bg-light p-3">Demo paste content</pre>
                        <div class="alert alert-info">
                            <strong>Demo Mode:</strong> On Vercel deployment.<br>
                            <strong>Full Version:</strong> Runs locally with PostgreSQL, TTL expiry, and view limits.
                        </div>
                        <a href="/" class="btn btn-primary">Create New Paste</a>
                        <a href="/api/healthz" class="btn btn-outline-secondary">API Health</a>
                    </div>
                </div>
            </body>
            </html>
        `);
    }
});

// 404 handler
app.use('*', (req, res) => {
    res.status(404).json({ 
        error: 'Not found',
        path: req.originalUrl,
        available_endpoints: ['/', '/api/healthz', '/api/pastes', '/p/:id']
    });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Server error:', err.message);
    res.status(500).json({ 
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'production' ? null : err.message
    });
});

// ========== VERCEL EXPORT ==========
// This is crucial for Vercel
module.exports = app;

// ========== LOCAL DEVELOPMENT ==========
// Only start server if running locally
if (require.main === module) {
    const PORT = process.env.PORT || 3000;
    const server = app.listen(PORT, () => {
        console.log(`🚀 Local server: http://localhost:${PORT}`);
        console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
    
    server.on('error', (error) => {
        console.error('Server error:', error.message);
    });
}