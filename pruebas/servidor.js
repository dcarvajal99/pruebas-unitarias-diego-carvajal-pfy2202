// Servidor MSW de las pruebas: los mismos handlers que usa el navegador (src/mocks/handlers.js),
// levantados en Node. Responde todas las integraciones con el backend: la API REST de destinos
// y la API GraphQL de vuelos, hoteles y reservas. Una prueba puede cambiar una respuesta con
// servidor.use(...); se restablece al terminar cada prueba (pruebas/configuracion.js).
import { setupServer } from 'msw/node';
import { handlers } from '../src/mocks/handlers.js';

export const servidor = setupServer(...handlers);
