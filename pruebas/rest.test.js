// Casos R (API REST de destinos) y E (errores de red y HTTP): el cliente pedirJSON contra los
// mismos handlers de MSW que usa el navegador, levantados en Node (pruebas/servidor.js). Ver pruebas/matriz-de-casos.md.
import { http, HttpResponse } from 'msw';
import { peticionesEnCurso } from '../src/api/actividad.js';
import { ErrorApi, esperarServidor, pedirJSON } from '../src/api/cliente.js';
import { cambiarSimulacion } from '../src/mocks/simulacion.js';
import { servidor } from './servidor.js';

// Ejecuta la petición y devuelve el error que lanza (o falla si no lanza ninguno).
async function errorDe(promesa) {
    try {
        await promesa;
    } catch (error) {
        return error;
    }
    throw new Error('La petición no falló');
}

describe('API REST de destinos', () => {
    test('R1 GET /api/destinos lista los 9 destinos con país, región y actividades populares', async () => {
        const destinos = await pedirJSON('destinos');
        expect(destinos).toHaveLength(9);
        expect(destinos[0]).toEqual({
            id: 'cusco', nombre: 'Cusco', pais: 'Perú', region: 'Sudamérica',
            actividades: ['Machu Picchu', 'Valle Sagrado', 'Mercado de San Pedro', 'Montaña de Colores'],
        });
    });

    test('R2 GET /api/destinos/:id entrega el detalle completo', async () => {
        const destino = await pedirJSON('destinos/lisboa');
        expect(destino).toMatchObject({ nombre: 'Lisboa', pais: 'Portugal', idioma: 'Portugués', moneda: 'Euro (EUR)' });
        expect(destino.descripcion).toBeTruthy();
    });

    test('R3 las consultas esperan a que el servidor simulado esté listo', async () => {
        let marcarListo;
        esperarServidor(new Promise((resolver) => (marcarListo = resolver)));
        let respondio = false;
        const consulta = pedirJSON('destinos').then((datos) => {
            respondio = true;
            return datos;
        });
        await new Promise((resolver) => setTimeout(resolver, 20));
        expect(respondio).toBe(false);
        marcarListo();
        expect(await consulta).toHaveLength(9);
    });

    test('R4 cada petición suma al indicador de actividad al empezar y resta al terminar', async () => {
        const consulta = pedirJSON('destinos');
        await new Promise((resolver) => setTimeout(resolver, 0));
        expect(peticionesEnCurso()).toBe(1);
        await consulta;
        expect(peticionesEnCurso()).toBe(0);
    });
});

describe('Errores de las peticiones REST', () => {
    test('E1 un destino inexistente responde 404 con un mensaje', async () => {
        const error = await errorDe(pedirJSON('destinos/marte'));
        expect(error).toBeInstanceOf(ErrorApi);
        expect(error).toMatchObject({ tipo: 'no-encontrado', estado: 404 });
        expect(error.message).toMatch(/marte/);
    });

    test('E2 con el servidor en error, la petición termina en un error 500', async () => {
        cambiarSimulacion('error');
        expect(await errorDe(pedirJSON('destinos'))).toMatchObject({ tipo: 'servidor', estado: 500 });
    });

    test('E3 sin conexión, el error es de red (distinto de un error HTTP)', async () => {
        cambiarSimulacion('sin-conexion');
        const error = await errorDe(pedirJSON('destinos'));
        expect(error).toMatchObject({ tipo: 'red', estado: null });
    });

    test('E4 si el servidor no responde, el cliente se rinde al tiempo máximo', async () => {
        cambiarSimulacion('sin-respuesta');
        expect(await errorDe(pedirJSON('destinos', { tiempoMaximo: 50 }))).toMatchObject({ tipo: 'tiempo' });
        expect(peticionesEnCurso()).toBe(0);
    });

    test('E5 una respuesta que no es JSON es un error de respuesta', async () => {
        servidor.use(http.get('*/api/destinos', () => new HttpResponse('<html>caído</html>', { headers: { 'Content-Type': 'text/html' } })));
        expect(await errorDe(pedirJSON('destinos'))).toMatchObject({ tipo: 'respuesta' });
    });

    test('E6 cancelar desde afuera no se confunde con un error del servidor', async () => {
        cambiarSimulacion('lento');
        const controlador = new AbortController();
        const promesa = pedirJSON('destinos', { signal: controlador.signal });
        controlador.abort();
        const error = await errorDe(promesa);
        expect(error).not.toBeInstanceOf(ErrorApi);
        expect(error.name).toBe('AbortError');
    });

    test('E7 si el servidor simulado no arranca, la consulta falla como error de red', async () => {
        const fallido = Promise.reject(new Error('Sin Service Worker'));
        fallido.catch(() => {});
        esperarServidor(fallido);
        expect(await errorDe(pedirJSON('destinos'))).toMatchObject({ tipo: 'red' });
    });
});
