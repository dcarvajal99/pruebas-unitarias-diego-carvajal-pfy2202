// Se ejecuta antes de cada archivo de pruebas (setupFilesAfterEnv en jest.config.js).
import '@testing-library/jest-dom';
import { vaciar } from '../src/api/cache.js';
import { esperarServidor } from '../src/api/cliente.js';
import { reiniciarDatos } from '../src/mocks/datos.js';
import { cambiarRetardoBase, cambiarSimulacion } from '../src/mocks/simulacion.js';
import { servidor } from './servidor.js';

// jsdom no implementa el desplazamiento de la ventana (la plantilla vuelve arriba al cambiar de
// página): se reemplaza por una función simulada.
window.scrollTo = jest.fn();

// Una petición que ningún handler atiende es un error: así ninguna prueba llega a la red real.
beforeAll(() => servidor.listen({ onUnhandledRequest: 'error' }));
afterAll(() => servidor.close());

// Cada prueba parte igual: servidor normal y sin demora, datos originales, cachés y
// almacenamiento del navegador vacíos.
beforeEach(() => {
    cambiarSimulacion('normal');
    cambiarRetardoBase(0);
    reiniciarDatos();
    vaciar();
    esperarServidor(Promise.resolve());
    localStorage.clear();
    sessionStorage.clear();
});
afterEach(() => servidor.resetHandlers());
