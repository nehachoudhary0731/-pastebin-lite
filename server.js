require('dotenv').config({ path: __dirname + '/.env' });
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet({
    contentSecurityPolicy: false, // Temporarily disable for development
}));
app.use(cors());

// Rate limiting
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // Limit each IP to 100 requests per windowMs
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests, please try again later.' }
});

// Apply to API routes
app.use('/api/', apiLimiter);

// Body parsing middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files - check if directory exists
const publicPath = path.join(__dirname, 'src/public');
if (fs.existsSync(publicPath)) {
    app.use(express.static(publicPath));
} else {
    console.log('Public directory not found, skipping static files');
}

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'src/views'));

// Import routes
let webRouter, apiRouter;
try {
    webRouter = require('./src/app/routes/web');
    apiRouter = require('./src/app/routes/api');
} catch (error) {
    console.error('Error loading routes:', error.message);
    // Create basic routes if files don't exist
    webRouter = express.Router();
    apiRouter = express.Router();
    
    webRouter.get('/', (req, res) => {
        res.send(`
            <h1>Pastebin Lite</h1>
            <p>Application is running!</p>
            <p>Routes are being loaded...</p>
            <a href="/api/healthz">Health Check</a>
        `);
    });
    
    apiRouter.get('/healthz', (req, res) => {
        res.json({ ok: true, message: 'Service is running' });
    });
}

// Routes
app.use('/', webRouter);
app.use('/api', apiRouter);

// Health check endpoint (fallback)
app.get('/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err.stack);
    const status = err.status || 500;
    const message = process.env.NODE_ENV === 'production' 
        ? 'Something went wrong!' 
        : err.message;
    
    if (req.accepts('html')) {
        res.status(status).send(`
            <h1>Error ${status}</h1>
            <p>${message}</p>
            <a href="/">Go Home</a>
        `);
    } else {
        res.status(status).json({ 
            error: message,
            status: status
        });
    }
});

// 404 handler
app.use('*', (req, res) => {
    if (req.accepts('html')) {
        res.status(404).send(`
            <h1>404 - Not Found</h1>
            <p>The requested page could not be found.</p>
            <a href="/">Go to Home Page</a>
        `);
    } else if (req.accepts('json')) {
        res.status(404).json({ 
            error: 'Not found',
            path: req.originalUrl
        });
    } else {
        res.status(404).send('Not found');
    }
});

// Get local IP address for network access
function getLocalIp() {
    try {
        const interfaces = require('os').networkInterfaces();
        for (const name of Object.keys(interfaces)) {
            for (const iface of interfaces[name]) {
                if (iface.family === 'IPv4' && !iface.internal) {
                    return iface.address;
                }
            }
        }
    } catch (err) {
        console.log('Could not get local IP:', err.message);
    }
    return 'localhost';
}

// Start server
const server = app.listen(PORT, () => {
    const localIp = getLocalIp();
    
    console.log('\n' + '='.repeat(50));
    console.log(' Pastebin Lite Server Started Successfully!');
    console.log('='.repeat(50));
    console.log(` Port: ${PORT}`);
    console.log(` Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(` Test Mode: ${process.env.TEST_MODE === '1' ? 'Enabled' : 'Disabled'}`);
    console.log('\n Application URLs:');
    console.log(`   Local:  http://localhost:${PORT}`);
    console.log(`   Network: http://${localIp}:${PORT}`);
    console.log('\n API Endpoints:');
    console.log(`   Health: http://localhost:${PORT}/api/healthz`);
    console.log(`   Create: http://localhost:${PORT}/api/pastes`);
    console.log('\n🖥️  Web Interface:');
    console.log(`   Home: http://localhost:${PORT}`);
    console.log('='.repeat(50));
    console.log('\n Server is ready! Press Ctrl+C to stop.');
    console.log('='.repeat(50));
});

// Handle server errors
server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
        console.error(` Port ${PORT} is already in use.`);
        console.log('Try:');
        console.log(`1. Change PORT in .env file (currently: ${PORT})`);
        console.log('2. Or kill the process using the port');
        process.exit(1);
    } else {
        console.error(' Server error:', error.message);
        process.exit(1);
    }
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n\n Shutting down server gracefully...');
    server.close(() => {
        console.log(' Server closed');
        process.exit(0);
    });
});

module.exports = app;