const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/database');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const compression = require('compression');

// Load env vars
dotenv.config();

// Connect to database
connectDB();

const app = express();

// Security headers
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            scriptSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", "data:", "https:"]
        }
    },
    crossOriginEmbedderPolicy: false
}));

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // Limit each IP to 1000 requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
    standardHeaders: true,
    legacyHeaders: false,
    skip: (req) => {
        // Skip rate limiting for health checks
        return req.url === '/api/health' || req.url === '/';
    }
});

app.use('/api/', limiter);

// Enhanced CORS configuration
const corsOptions = {
    origin: [
        'http://localhost:3000',
        'http://localhost:5000',
        'http://127.0.0.1:3000',
        process.env.FRONTEND_URL
    ].filter(Boolean),
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: [
        'Content-Type', 
        'Authorization', 
        'X-Requested-With',
        'Accept',
        'X-API-Key'
    ],
    credentials: true,
    optionsSuccessStatus: 200,
    maxAge: 86400 // 24 hours
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Compression (gzip)
app.use(compression());

// Body parsers
app.use(express.json({
    limit: '10mb',
    verify: (req, res, buf) => {
        req.rawBody = buf;
    }
}));
app.use(express.urlencoded({ 
    extended: true, 
    limit: '10mb' 
}));

// Request logging
if (process.env.NODE_ENV === 'development') {
    app.use(morgan('dev'));
} else {
    app.use(morgan('combined', {
        skip: (req) => req.url === '/api/health'
    }));
}

// Custom request logging middleware
app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
        const duration = Date.now() - start;
        console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} - ${res.statusCode} - ${duration}ms - ${req.ip}`);
    });
    next();
});

// Routes configuration
const routes = {
    '/api/auth': './routes/authRoutes',
    '/api/visitors': './routes/visitorRoutes',
    '/api/departments': './routes/departmentRoutes',
    '/api/gates': './routes/gateRoutes',
    '/api/admin': './routes/adminRoutes',
    '/api/emergency': './routes/emergencyRoutes',
    '/api/emergency-status': './routes/emergencyStatusRoutes',
    '/api/documents': './routes/documentRoutes',
    '/api/routing': './routes/routingRoutes',
    '/api/blacklist': './routes/blacklistRoutes',
    '/api/audit': './routes/auditRoutes',
    '/api/analytics': './routes/analyticsRoutes',
    '/api/notifications': './routes/notificationRoutes',
    '/api/compliance': './routes/complianceRoutes' // ADDED THIS LINE
};

// Dynamically register routes with error handling
Object.entries(routes).forEach(([path, routePath]) => {
    try {
        const router = require(routePath);
        app.use(path, router);
        console.log(`✅ Routes loaded: ${path}`);
    } catch (error) {
        if (error.code === 'MODULE_NOT_FOUND') {
            console.log(`⚠️  Routes not found: ${path} - Skipping...`);
        } else {
            console.error(`❌ Error loading routes ${path}:`, error.message);
        }
    }
});

// Static file serving
app.use('/uploads', express.static('uploads', {
    maxAge: '1d',
    setHeaders: (res, path) => {
        if (path.endsWith('.pdf') || path.endsWith('.jpg') || path.endsWith('.png')) {
            res.set('Cache-Control', 'public, max-age=86400');
        }
    }
}));

app.use('/exports', express.static('exports', {
    maxAge: '1h',
    setHeaders: (res, path) => {
        res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    }
}));

// Health check endpoint
app.get('/api/health', (req, res) => {
    const healthData = {
        status: 'OK',
        timestamp: new Date().toISOString(),
        service: 'Visitor Management API',
        version: '1.0.0',
        environment: process.env.NODE_ENV || 'development',
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        database: 'connected', // You can add actual DB connection check here
        nodeVersion: process.version,
        platform: process.platform
    };
    
    res.json(healthData);
});

// Emergency test endpoint
app.get('/api/emergency/test', (req, res) => {
    res.json({
        success: true,
        message: 'Emergency endpoint is working',
        timestamp: new Date().toISOString(),
        routes: {
            overrides: 'GET /api/emergency/overrides',
            createOverride: 'POST /api/emergency/override',
            status: 'GET /api/emergency-status'
        }
    });
});

// Root endpoint
app.get('/', (req, res) => {
    res.json({
        message: 'Visitor Management API',
        version: '1.0.0',
        documentation: 'Available at /api/health',
        status: 'operational',
        endpoints: [
            '/api/health',
            '/api/auth',
            '/api/visitors',
            '/api/departments',
            '/api/gates',
            '/api/admin',
            '/api/emergency',
            '/api/documents',
            '/api/audit',
            '/api/compliance' // ADDED THIS LINE
        ],
        timestamp: new Date().toISOString()
    });
});

// API documentation endpoint
app.get('/api/docs', (req, res) => {
    res.json({
        api: 'Visitor Management System',
        version: '1.0.0',
        description: 'Secure visitor management and tracking system',
        endpoints: {
            auth: {
                login: 'POST /api/auth/login',
                register: 'POST /api/auth/register',
                logout: 'POST /api/auth/logout',
                refresh: 'POST /api/auth/refresh'
            },
            visitors: {
                getAll: 'GET /api/visitors',
                create: 'POST /api/visitors',
                getOne: 'GET /api/visitors/:id',
                update: 'PUT /api/visitors/:id',
                checkIn: 'POST /api/visitors/:id/checkin',
                checkOut: 'POST /api/visitors/:id/checkout'
            },
            compliance: { // ADDED THIS SECTION
                getAll: 'GET /api/compliance',
                getReports: 'GET /api/compliance/reports',
                generateReport: 'POST /api/compliance/reports/generate',
                exportReport: 'GET /api/compliance/reports/export/:format'
            },
            emergency: {
                test: 'GET /api/emergency/test',
                overrides: 'GET /api/emergency/overrides',
                createOverride: 'POST /api/emergency/override',
                status: 'GET /api/emergency-status'
            }
        }
    });
});

// Global error handling middleware
app.use((err, req, res, next) => {
    const statusCode = err.statusCode || 500;
    const isProduction = process.env.NODE_ENV === 'production';
    
    console.error('❌ Error:', {
        message: err.message,
        stack: err.stack,
        url: req.originalUrl,
        method: req.method,
        ip: req.ip,
        timestamp: new Date().toISOString()
    });
    
    res.status(statusCode).json({ 
        success: false,
        error: {
            name: err.name || 'InternalServerError',
            message: err.message || 'Something went wrong',
            statusCode,
            ...(!isProduction && { stack: err.stack })
        },
        timestamp: new Date().toISOString(),
        requestId: req.id || Date.now().toString(36) + Math.random().toString(36).substr(2)
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Endpoint not found',
        requestedUrl: req.url,
        method: req.method,
        timestamp: new Date().toISOString(),
        availableEndpoints: [
            'GET /',
            'GET /api/health',
            'GET /api/docs',
            'GET /api/emergency/test',
            'POST /api/auth/login',
            'GET /api/visitors',
            'GET /api/emergency/overrides',
            'GET /api/compliance' // ADDED THIS LINE
        ]
    });
});

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('💥 Uncaught Exception:', error);
    // Graceful shutdown logic here if needed
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('⚠️ Unhandled Rejection at:', promise, 'reason:', reason);
});

const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || '0.0.0.0';

const server = app.listen(PORT, HOST, () => {
    console.log('\n' + '='.repeat(60));
    console.log(`🚀 Server successfully started!`);
    console.log('='.repeat(60));
    console.log(`📦 Application: Visitor Management System`);
    console.log(`🌐 Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log(`🔗 API URL: http://${HOST}:${PORT}`);
    console.log(`📊 Health Check: http://${HOST}:${PORT}/api/health`);
    console.log(`📚 API Docs: http://${HOST}:${PORT}/api/docs`);
    console.log(`🔧 Emergency Test: http://${HOST}:${PORT}/api/emergency/test`);
    console.log(`📋 Compliance API: http://${HOST}:${PORT}/api/compliance`); // ADDED THIS LINE
    console.log(`🖥️  Frontend: http://localhost:3000`);
    console.log(`⏰ Started at: ${new Date().toISOString()}`);
    console.log('='.repeat(60) + '\n');
});

// Graceful shutdown
const gracefulShutdown = () => {
    console.log('\n🛑 Received shutdown signal, closing server gracefully...');
    
    server.close(() => {
        console.log('✅ HTTP server closed');
        // Close database connections here if needed
        console.log('👋 Process terminated');
        process.exit(0);
    });

    // Force close after 10 seconds
    setTimeout(() => {
        console.error('⏰ Could not close connections in time, forcefully shutting down');
        process.exit(1);
    }, 10000);
};

process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

module.exports = app;