# APEX WebSocket Service

Microservicio WebSocket profesional para integración con Oracle APEX.

## Instalación
```bash
npm install
cp .env.example .env
# Editar .env con tu configuración
```

## Ejecución

### Desarrollo
```bash
npm run dev
```

### Producción (PM2)
```bash
npm run prod
```

### Docker
```bash
docker-compose up -d
```

## Endpoints API

### Health Check
```
GET /api/health
```

### Stats
```
GET /api/stats
```

### Emitir Evento
```
POST /api/emit
Content-Type: application/json

{
  "action": "emitToRoom",
  "room": "urgencias:recepcion",
  "event": "websocket:message",
  "data": {
    "ticket": "A001",
    "paciente": "Juan Perez"
  }
}
```

## Monitoreo PM2
```bash
pm2 monit              # Monitor en tiempo real
pm2 logs apex-websocket   # Ver logs
pm2 restart apex-websocket # Restart
pm2 stop apex-websocket    # Detener
```

## Producción

- Usar reverse proxy (nginx/apache)
- Configurar SSL/TLS
- Habilitar Redis para múltiples instancias
- Configurar firewall
- Monitoring con PM2 Plus o similar