const express = require('express');
const http = require('http');
const socketIO = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');

const config = require('./config');
const logger = require('./utils/logger');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');
const apiRoutes = require('./routes/api');
const socketService = require('./services/socketService');

// Crear app Express
const app = express();
const server = http.createServer(app);

// Configurar Socket.IO
const io = socketIO(server, {
  cors: {
    origin: config.corsOrigins,
    methods: ['GET', 'POST'],
    credentials: true
  },
  pingTimeout: config.socket.pingTimeout,
  pingInterval: config.socket.pingInterval,
  maxHttpBufferSize: config.socket.maxHttpBufferSize
});

// Middleware
app.use(helmet());
app.use(compression());
app.use(cors({
  origin: config.corsOrigins,
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(requestLogger);

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: 'Demasiadas solicitudes, intente más tarde'
});
app.use('/api', limiter);

// Rutas
app.use('/api', apiRoutes);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    service: 'APEX WebSocket Service',
    version: '1.0.0',
    status: 'running',
    endpoints: {
      health: '/api/health',
      stats: '/api/stats',
      register: 'POST /api/register',
      unregister: 'POST /api/unregister',
      emit: 'POST /api/emit'
    }
  });
});

// Error handling
app.use(errorHandler);

// Inicializar Socket.IO
socketService.initialize(io);

// Manejo de señales para graceful shutdown
process.on('SIGTERM', gracefulShutdown);
process.on('SIGINT', gracefulShutdown);

function gracefulShutdown() {
  logger.info('Iniciando graceful shutdown...');
  
  server.close(() => {
    logger.info('Servidor HTTP cerrado');
    
    io.close(() => {
      logger.info('Socket.IO cerrado');
      process.exit(0);
    });
  });
  
  // Force shutdown después de 10 segundos
  setTimeout(() => {
    logger.error('Forzando shutdown después de timeout');
    process.exit(1);
  }, 10000);
}

// Iniciar servidor
server.listen(config.port, () => {
  logger.info({
    message: 'Servidor iniciado',
    port: config.port,
    env: config.env,
    nodeVersion: process.version
  });
  
  console.log(`
╔═══════════════════════════════════════════╗
║   APEX WebSocket Service                  ║
║   Puerto: ${config.port}                         ║
║   Ambiente: ${config.env}              ║
╚═══════════════════════════════════════════╝
  `);
});

// Manejo de errores no capturados
process.on('uncaughtException', (error) => {
  logger.error({
    message: 'Uncaught Exception',
    error: error.message,
    stack: error.stack
  });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error({
    message: 'Unhandled Rejection',
    reason,
    promise
  });
});

module.exports = { app, server, io };