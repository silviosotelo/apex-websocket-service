# Testing Guide

## Ejecutar Tests

### Todos los tests
```bash
npm test
```

### Tests en modo watch
```bash
npm run test:watch
```

### Solo tests unitarios
```bash
npm run test:unit
```

### Solo tests API
```bash
npm run test:api
```

## Postman Collection

### Importar colección
1. Abrir Postman
2. Click en "Import"
3. Seleccionar `postman/APEX_WebSocket_Service.postman_collection.json`
4. Importar `postman/APEX_WebSocket_Environment.postman_environment.json`

### Usar la colección
1. Seleccionar environment "APEX WebSocket - Development"
2. Iniciar servidor: `npm start`
3. Ejecutar requests en orden:
   - Health Check
   - Register User
   - Emit Events
   - Get Stats

### Variables de entorno
- `base_url`: URL del servidor (default: http://localhost:3000)
- `room_urgencias`: urgencias:recepcion
- `room_consultorio`: consultorio:recepcion
- `room_pediatria`: pediatria:recepcion

## Coverage Report
El reporte de cobertura se genera en `coverage/lcov-report/index.html`