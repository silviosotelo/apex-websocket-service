const express = require('express');
const Joi = require('joi');
const socketService = require('../services/socketService');
const roomService = require('../services/roomService');
const logger = require('../utils/logger');

const router = express.Router();

// Validación schemas
const registerSchema = Joi.object({
  action: Joi.string().valid('register').required(),
  room: Joi.string().required(),
  userName: Joi.string().required(),
  sessionId: Joi.string().required()
});

const unregisterSchema = Joi.object({
  action: Joi.string().valid('unregister').required(),
  room: Joi.string().required(),
  userName: Joi.string().required(),
  sessionId: Joi.string().required()
});

const emitSchema = Joi.object({
  action: Joi.string().valid('emitToUser', 'emitToRoom').required(),
  room: Joi.string().when('action', {
    is: 'emitToRoom',
    then: Joi.required()
  }),
  userName: Joi.string().when('action', {
    is: 'emitToUser',
    then: Joi.required()
  }),
  event: Joi.string().required(),
  data: Joi.any().optional()
});

// Middleware de validación
function validate(schema) {
  return (req, res, next) => {
    const { error } = schema.validate(req.body);
    if (error) {
      logger.warn({
        action: 'VALIDATION_ERROR',
        error: error.details[0].message,
        body: req.body
      });
      return res.status(400).json({
        success: false,
        error: error.details[0].message
      });
    }
    next();
  };
}

// Health check
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    memory: process.memoryUsage()
  });
});

// Stats endpoint
router.get('/stats', (req, res) => {
  const stats = roomService.getStats();
  res.json({
    success: true,
    stats
  });
});

// Registrar usuario en room
router.post('/register', validate(registerSchema), (req, res) => {
  try {
    const { room, userName, sessionId } = req.body;
    
    logger.info({
      action: 'REGISTER_USER',
      room,
      userName,
      sessionId
    });
    
    res.json({
      success: true,
      message: 'Usuario registrado',
      token: `${room}:${userName}:${sessionId}`
    });
  } catch (error) {
    logger.error({
      action: 'REGISTER_ERROR',
      error: error.message
    });
    res.status(500).json({
      success: false,
      error: 'Error al registrar usuario'
    });
  }
});

// Desregistrar usuario
router.post('/unregister', validate(unregisterSchema), (req, res) => {
  try {
    const { room, userName } = req.body;
    
    roomService.removeUserFromRoom(room, userName);
    
    logger.info({
      action: 'UNREGISTER_USER',
      room,
      userName
    });
    
    res.json({
      success: true,
      message: 'Usuario desregistrado'
    });
  } catch (error) {
    logger.error({
      action: 'UNREGISTER_ERROR',
      error: error.message
    });
    res.status(500).json({
      success: false,
      error: 'Error al desregistrar usuario'
    });
  }
});

// Emitir eventos
router.post('/emit', (req, res, next) => {
  const apiKey = process.env.API_KEY;
  if (apiKey && req.headers['x-ws-api-key'] !== apiKey) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }
  next();
}, validate(emitSchema), (req, res) => {
  try {
    const { action, room, userName, event, data } = req.body;
    
    let success = false;
    
    if (action === 'emitToUser') {
      success = socketService.emitToUser(userName, event, data);
    } else if (action === 'emitToRoom') {
      success = socketService.emitToRoom(room, event, data);
    }
    
    res.json({
      success,
      message: success ? 'Evento emitido' : 'Usuario no conectado'
    });
  } catch (error) {
    logger.error({
      action: 'EMIT_ERROR',
      error: error.message
    });
    res.status(500).json({
      success: false,
      error: 'Error al emitir evento'
    });
  }
});

module.exports = router;