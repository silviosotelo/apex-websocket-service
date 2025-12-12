const logger = require('../utils/logger');

class RoomService {
  constructor() {
    this.rooms = new Map(); // room -> Set<userName>
    this.users = new Map(); // userName -> { socketId, rooms: Set }
  }
  
  addUserToRoom(room, userName, socketId) {
    // Agregar room
    if (!this.rooms.has(room)) {
      this.rooms.set(room, new Set());
    }
    this.rooms.get(room).add(userName);
    
    // Agregar usuario
    if (!this.users.has(userName)) {
      this.users.set(userName, { socketId, rooms: new Set() });
    }
    this.users.get(userName).rooms.add(room);
    this.users.get(userName).socketId = socketId;
    
    logger.info({
      action: 'USER_JOINED_ROOM',
      room,
      userName,
      socketId,
      roomSize: this.rooms.get(room).size
    });
  }
  
  removeUserFromRoom(room, userName) {
    if (this.rooms.has(room)) {
      this.rooms.get(room).delete(userName);
      if (this.rooms.get(room).size === 0) {
        this.rooms.delete(room);
      }
    }
    
    if (this.users.has(userName)) {
      this.users.get(userName).rooms.delete(room);
      if (this.users.get(userName).rooms.size === 0) {
        this.users.delete(userName);
      }
    }
    
    logger.info({
      action: 'USER_LEFT_ROOM',
      room,
      userName
    });
  }
  
  removeUserFromAllRooms(userName) {
    if (!this.users.has(userName)) return;
    
    const userRooms = Array.from(this.users.get(userName).rooms);
    userRooms.forEach(room => this.removeUserFromRoom(room, userName));
    
    this.users.delete(userName);
    
    logger.info({
      action: 'USER_DISCONNECTED',
      userName,
      rooms: userRooms
    });
  }
  
  getUserSocketId(userName) {
    return this.users.has(userName) 
      ? this.users.get(userName).socketId 
      : null;
  }
  
  getRoomUsers(room) {
    return this.rooms.has(room) 
      ? Array.from(this.rooms.get(room)) 
      : [];
  }
  
  getStats() {
    return {
      totalRooms: this.rooms.size,
      totalUsers: this.users.size,
      rooms: Array.from(this.rooms.entries()).map(([room, users]) => ({
        name: room,
        userCount: users.size
      }))
    };
  }
  
  findUserBySocketId(socketId) {
    for (const [userName, userData] of this.users.entries()) {
      if (userData.socketId === socketId) {
        return userName;
      }
    }
    return null;
  }
}

module.exports = new RoomService();