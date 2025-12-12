const request = require('supertest');
const { app, server, io } = require('../src/server');
const socketClient = require('socket.io-client');

describe('APEX WebSocket Service - API Tests', () => {
  let socketUrl;
  
  beforeAll(() => {
    socketUrl = `http://localhost:${process.env.PORT || 3000}`;
  });
  
  afterAll((done) => {
    server.close(done);
  });
  
  describe('GET /', () => {
    it('debe retornar información del servicio', async () => {
      const response = await request(app).get('/');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('service');
      expect(response.body).toHaveProperty('version');
      expect(response.body).toHaveProperty('status', 'running');
    });
  });
  
  describe('GET /api/health', () => {
    it('debe retornar estado del servidor', async () => {
      const response = await request(app).get('/api/health');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('status', 'ok');
      expect(response.body).toHaveProperty('uptime');
      expect(response.body).toHaveProperty('timestamp');
      expect(response.body).toHaveProperty('memory');
    });
  });
  
  describe('GET /api/stats', () => {
    it('debe retornar estadísticas del servicio', async () => {
      const response = await request(app).get('/api/stats');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('stats');
      expect(response.body.stats).toHaveProperty('totalRooms');
      expect(response.body.stats).toHaveProperty('totalUsers');
      expect(response.body.stats).toHaveProperty('rooms');
    });
  });
  
  describe('POST /api/register', () => {
    it('debe registrar un usuario exitosamente', async () => {
      const userData = {
        action: 'register',
        room: 'urgencias:recepcion',
        userName: 'TV_TEST_1',
        sessionId: 'test-session-123'
      };
      
      const response = await request(app)
        .post('/api/register')
        .send(userData)
        .set('Content-Type', 'application/json');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('token');
      expect(response.body.token).toContain(userData.room);
    });
    
    it('debe fallar con datos incompletos', async () => {
      const incompleteData = {
        action: 'register',
        room: 'urgencias:recepcion'
        // Falta userName y sessionId
      };
      
      const response = await request(app)
        .post('/api/register')
        .send(incompleteData)
        .set('Content-Type', 'application/json');
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
    });
    
    it('debe fallar con action inválida', async () => {
      const invalidData = {
        action: 'invalid_action',
        room: 'urgencias:recepcion',
        userName: 'TV_TEST_1',
        sessionId: 'test-session-123'
      };
      
      const response = await request(app)
        .post('/api/register')
        .send(invalidData)
        .set('Content-Type', 'application/json');
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('success', false);
    });
  });
  
  describe('POST /api/unregister', () => {
    it('debe desregistrar un usuario exitosamente', async () => {
      const userData = {
        action: 'unregister',
        room: 'urgencias:recepcion',
        userName: 'TV_TEST_1',
        sessionId: 'test-session-123'
      };
      
      const response = await request(app)
        .post('/api/unregister')
        .send(userData)
        .set('Content-Type', 'application/json');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('message');
    });
  });
  
  describe('POST /api/emit', () => {
    it('debe emitir evento a room exitosamente', async () => {
      const emitData = {
        action: 'emitToRoom',
        room: 'urgencias:recepcion',
        event: 'websocket:message',
        data: {
          ticket: 'A001',
          paciente: 'Juan Perez',
          consultorio: 'Consultorio 1',
          medico: 'Dr. Smith'
        }
      };
      
      const response = await request(app)
        .post('/api/emit')
        .send(emitData)
        .set('Content-Type', 'application/json');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success');
      expect(response.body).toHaveProperty('message');
    });
    
    it('debe emitir evento a usuario específico', async () => {
      const emitData = {
        action: 'emitToUser',
        userName: 'TV_TEST_1',
        event: 'websocket:message',
        data: {
          ticket: 'A002',
          paciente: 'Maria Lopez'
        }
      };
      
      const response = await request(app)
        .post('/api/emit')
        .send(emitData)
        .set('Content-Type', 'application/json');
      
      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('success');
    });
    
    it('debe fallar con action inválida', async () => {
      const invalidData = {
        action: 'invalidAction',
        room: 'urgencias:recepcion',
        event: 'websocket:message'
      };
      
      const response = await request(app)
        .post('/api/emit')
        .send(invalidData)
        .set('Content-Type', 'application/json');
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('success', false);
    });
    
    it('debe fallar sin event', async () => {
      const invalidData = {
        action: 'emitToRoom',
        room: 'urgencias:recepcion'
        // Falta event
      };
      
      const response = await request(app)
        .post('/api/emit')
        .send(invalidData)
        .set('Content-Type', 'application/json');
      
      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('success', false);
    });
  });
  
  describe('WebSocket Connection', () => {
    let client;
    
    afterEach(() => {
      if (client && client.connected) {
        client.disconnect();
      }
    });
    
    it('debe conectar cliente WebSocket exitosamente', (done) => {
      client = socketClient(socketUrl, {
        reconnection: false,
        forceNew: true
      });
      
      client.on('connect', () => {
        expect(client.connected).toBe(true);
        done();
      });
      
      client.on('connect_error', (error) => {
        done(error);
      });
    });
    
    it('debe unirse a un room y recibir confirmación', (done) => {
      client = socketClient(socketUrl, {
        reconnection: false,
        forceNew: true
      });
      
      client.on('connect', () => {
        client.emit('join-room', {
          room: 'test:room',
          userName: 'test-user'
        });
      });
      
      client.on('joined', (data) => {
        expect(data).toHaveProperty('room', 'test:room');
        expect(data).toHaveProperty('userName', 'test-user');
        done();
      });
      
      client.on('error', (error) => {
        done(error);
      });
    });
    
    it('debe recibir eventos emitidos al room', (done) => {
      client = socketClient(socketUrl, {
        reconnection: false,
        forceNew: true
      });
      
      const testData = {
        ticket: 'TEST001',
        paciente: 'Test Patient'
      };
      
      client.on('connect', () => {
        client.emit('join-room', {
          room: 'test:events',
          userName: 'test-user-events'
        });
        
        // Esperar un momento para que se una al room
        setTimeout(() => {
          request(app)
            .post('/api/emit')
            .send({
              action: 'emitToRoom',
              room: 'test:events',
              event: 'test:event',
              data: testData
            })
            .set('Content-Type', 'application/json')
            .end();
        }, 100);
      });
      
      client.on('test:event', (data) => {
        expect(data).toEqual(testData);
        done();
      });
    });
    
    it('debe manejar error al unirse sin datos completos', (done) => {
      client = socketClient(socketUrl, {
        reconnection: false,
        forceNew: true
      });
      
      client.on('connect', () => {
        client.emit('join-room', {
          room: 'test:room'
          // Falta userName
        });
      });
      
      client.on('error', (error) => {
        expect(error).toHaveProperty('message');
        done();
      });
    });
  });
  
  describe('Rate Limiting', () => {
    it('debe aplicar rate limiting después de múltiples requests', async () => {
      const requests = [];
      const maxRequests = 105; // Más que el límite
      
      for (let i = 0; i < maxRequests; i++) {
        requests.push(
          request(app)
            .get('/api/health')
        );
      }
      
      const responses = await Promise.all(requests);
      const rateLimited = responses.some(r => r.status === 429);
      
      expect(rateLimited).toBe(true);
    }, 15000); // Timeout extendido para este test
  });
  
  describe('Error Handling', () => {
    it('debe retornar 404 para rutas no existentes', async () => {
      const response = await request(app).get('/api/no-existe');
      
      expect(response.status).toBe(404);
    });
    
    it('debe manejar JSON inválido', async () => {
      const response = await request(app)
        .post('/api/emit')
        .send('invalid json{')
        .set('Content-Type', 'application/json');
      
      expect(response.status).toBe(400);
    });
  });
});