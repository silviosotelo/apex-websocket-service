const logger = require('../utils/logger');
const roomService = require('./roomService');

class SocketService {
  constructor() {
    this.io = null;
  }
  
  initialize(io) {
    this.io = io;
    
    io.on('connection', (socket) => {
      logger.info({
        action: 'SOCKET_CONNECTED',
        socketId: socket.id,
        ip: socket.handshake.address
      });
      
      this.handleSocketEvents(socket);
    });
  }
  
  handleSocketEvents(socket) {
    // Cliente se une a un room
    socket.on('join-room', (data) => {
      try {
        const { room, userName } = data;
        
        if (!room || !userName) {
          socket.emit('error', { message: 'room y userName son requeridos' });
          return;
        }
        
        socket.join(room);
        roomService.addUserToRoom(room, userName, socket.id);
        
        socket.emit('joined', { room, userName });
        
        logger.info({
          action: 'JOIN_ROOM',
          room,
          userName,
          socketId: socket.id
        });
      } catch (error) {
        logger.error({ action: 'JOIN_ROOM_ERROR', error: error.message });
        socket.emit('error', { message: 'Error al unirse a la sala' });
      }
    });
    
    // Cliente deja un room
    socket.on('leave-room', (data) => {
      try {
        const { room, userName } = data;
        
        socket.leave(room);
        roomService.removeUserFromRoom(room, userName);
        
        logger.info({
          action: 'LEAVE_ROOM',
          room,
          userName,
          socketId: socket.id
        });
      } catch (error) {
        logger.error({ action: 'LEAVE_ROOM_ERROR', error: error.message });
      }
    });
    
    // Desconexión
    socket.on('disconnect', () => {
      const userName = roomService.findUserBySocketId(socket.id);
      
      if (userName) {
        roomService.removeUserFromAllRooms(userName);
      }
      
      logger.info({
        action: 'SOCKET_DISCONNECTED',
        socketId: socket.id,
        userName
      });
    });
  }
  
  emitToUser(userName, event, data) {
    const socketId = roomService.getUserSocketId(userName);
    
    if (!socketId) {
      logger.warn({
        action: 'EMIT_USER_NOT_FOUND',
        userName,
        event
      });
      return false;
    }
    
    this.io.to(socketId).emit(event, data);
    
    logger.info({
      action: 'EMIT_TO_USER',
      userName,
      event,
      socketId
    });
    
    return true;
  }
  
  emitToRoom(room, event, data) {
    this.io.to(room).emit(event, data);
    
    const userCount = roomService.getRoomUsers(room).length;
    
    logger.info({
      action: 'EMIT_TO_ROOM',
      room,
      event,
      userCount
    });
    
    return true;
  }
}

module.exports = new SocketService();