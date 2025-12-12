const roomService = require('../src/services/roomService');

describe('RoomService', () => {
  beforeEach(() => {
    // Limpiar estado entre tests
    roomService.rooms.clear();
    roomService.users.clear();
  });
  
  describe('addUserToRoom', () => {
    it('debe agregar usuario a room correctamente', () => {
      roomService.addUserToRoom('test:room', 'user1', 'socket123');
      
      expect(roomService.rooms.has('test:room')).toBe(true);
      expect(roomService.rooms.get('test:room').has('user1')).toBe(true);
      expect(roomService.users.has('user1')).toBe(true);
    });
    
    it('debe actualizar socketId si usuario ya existe', () => {
      roomService.addUserToRoom('test:room', 'user1', 'socket123');
      roomService.addUserToRoom('test:room', 'user1', 'socket456');
      
      const user = roomService.users.get('user1');
      expect(user.socketId).toBe('socket456');
    });
    
    it('debe permitir usuario en múltiples rooms', () => {
      roomService.addUserToRoom('room1', 'user1', 'socket123');
      roomService.addUserToRoom('room2', 'user1', 'socket123');
      
      const user = roomService.users.get('user1');
      expect(user.rooms.size).toBe(2);
      expect(user.rooms.has('room1')).toBe(true);
      expect(user.rooms.has('room2')).toBe(true);
    });
  });
  
  describe('removeUserFromRoom', () => {
    it('debe remover usuario de room', () => {
      roomService.addUserToRoom('test:room', 'user1', 'socket123');
      roomService.removeUserFromRoom('test:room', 'user1');
      
      expect(roomService.rooms.has('test:room')).toBe(false);
      expect(roomService.users.has('user1')).toBe(false);
    });
    
    it('debe eliminar room vacío', () => {
      roomService.addUserToRoom('test:room', 'user1', 'socket123');
      roomService.addUserToRoom('test:room', 'user2', 'socket456');
      
      roomService.removeUserFromRoom('test:room', 'user1');
      expect(roomService.rooms.has('test:room')).toBe(true);
      
      roomService.removeUserFromRoom('test:room', 'user2');
      expect(roomService.rooms.has('test:room')).toBe(false);
    });
  });
  
  describe('removeUserFromAllRooms', () => {
    it('debe remover usuario de todos los rooms', () => {
      roomService.addUserToRoom('room1', 'user1', 'socket123');
      roomService.addUserToRoom('room2', 'user1', 'socket123');
      roomService.addUserToRoom('room3', 'user1', 'socket123');
      
      roomService.removeUserFromAllRooms('user1');
      
      expect(roomService.users.has('user1')).toBe(false);
      expect(roomService.rooms.size).toBe(0);
    });
  });
  
  describe('getUserSocketId', () => {
    it('debe retornar socketId del usuario', () => {
      roomService.addUserToRoom('test:room', 'user1', 'socket123');
      
      const socketId = roomService.getUserSocketId('user1');
      expect(socketId).toBe('socket123');
    });
    
    it('debe retornar null si usuario no existe', () => {
      const socketId = roomService.getUserSocketId('noexiste');
      expect(socketId).toBe(null);
    });
  });
  
  describe('getRoomUsers', () => {
    it('debe retornar array de usuarios en room', () => {
      roomService.addUserToRoom('test:room', 'user1', 'socket123');
      roomService.addUserToRoom('test:room', 'user2', 'socket456');
      
      const users = roomService.getRoomUsers('test:room');
      expect(users).toHaveLength(2);
      expect(users).toContain('user1');
      expect(users).toContain('user2');
    });
    
    it('debe retornar array vacío si room no existe', () => {
      const users = roomService.getRoomUsers('noexiste');
      expect(users).toEqual([]);
    });
  });
  
  describe('getStats', () => {
    it('debe retornar estadísticas correctas', () => {
      roomService.addUserToRoom('room1', 'user1', 'socket123');
      roomService.addUserToRoom('room1', 'user2', 'socket456');
      roomService.addUserToRoom('room2', 'user3', 'socket789');
      
      const stats = roomService.getStats();
      
      expect(stats.totalRooms).toBe(2);
      expect(stats.totalUsers).toBe(3);
      expect(stats.rooms).toHaveLength(2);
    });
  });
  
  describe('findUserBySocketId', () => {
    it('debe encontrar usuario por socketId', () => {
      roomService.addUserToRoom('test:room', 'user1', 'socket123');
      
      const userName = roomService.findUserBySocketId('socket123');
      expect(userName).toBe('user1');
    });
    
    it('debe retornar null si socketId no existe', () => {
      const userName = roomService.findUserBySocketId('noexiste');
      expect(userName).toBe(null);
    });
  });
});