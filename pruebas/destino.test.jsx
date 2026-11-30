// Casos E: la página de un destino (paginas/Destino.jsx) con React Testing Library. La ficha
// viene de la API REST y los vuelos y hoteles de la API GraphQL, ambas simuladas por MSW. Se
// prueban las interacciones y el flujo de datos: elegir, el resumen, el total y los errores.
// Ver pruebas/matriz-de-casos.md.
import { screen, waitFor, within } from '@testing-library/react';
import { HttpResponse, graphql } from 'msw';
import { cambiarSimulacion } from '../src/mocks/simulacion.js';
import { servidor } from './servidor.js';
import { dibujarSitio, viajeGuardado } from './sitio.jsx';

const vuelos = () => screen.findByRole('list', { name: /^Vuelos a/ });
const hoteles = () => screen.findByRole('list', { name: /^Hoteles en/ });
const tarjeta = (lista, texto) => within(lista).getAllByRole('article').find((elemento) => elemento.textContent.includes(texto));
const resumen = () => screen.getByRole('complementary');

describe('Página de un destino', () => {
    test('E1 muestra la ficha (REST) y los vuelos y hoteles (GraphQL) del destino', async () => {
        dibujarSitio('/destinos/cusco');
        expect(await screen.findByRole('heading', { level: 1, name: 'Cusco' })).toBeInTheDocument();
        expect(await screen.findByText('Español y quechua')).toBeInTheDocument();
        expect(screen.getByText('Perú · Sudamérica')).toBeInTheDocument();

        expect(within(await vuelos()).getAllByRole('article')).toHaveLength(3);
        expect(within(await hoteles()).getAllByRole('article')).toHaveLength(3);
        expect(screen.getByText('3 vuelos de ida y vuelta')).toBeInTheDocument();
        expect(tarjeta(await vuelos(), 'LA2400')).toHaveTextContent('$389.990');
        expect(tarjeta(await hoteles(), 'Casa Inti')).toHaveTextContent('6 habitaciones libres');
    });

    test('E2 elegir vuelo y hotel arma el viaje: revisa las fechas del hotel y calcula el total', async () => {
        const { usuario } = dibujarSitio('/destinos/cusco');
        await usuario.click(within(tarjeta(await vuelos(), 'LA2400')).getByRole('button', { name: 'Elegir vuelo' }));
        expect(screen.getByText('Elegiste el vuelo LA2400.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: /Mi viaje/ })).toHaveTextContent('1');

        // Tambo del Valle recibe huéspedes desde enero: no sirve para un vuelo de diciembre.
        const tambo = tarjeta(await hoteles(), 'Tambo del Valle');
        expect(tambo).toHaveTextContent('No disponible en tus fechas');
        expect(within(tambo).getByRole('button', { name: 'Elegir hotel' })).toHaveAttribute('aria-disabled', 'true');

        await usuario.click(within(tarjeta(await hoteles(), 'Hotel Plaza de Armas')).getByRole('button', { name: 'Elegir hotel' }));
        expect(resumen()).toHaveTextContent('Vuelos (2 pasajeros)$779.980');
        expect(resumen()).toHaveTextContent('Hotel (6 noches, 1 habitación)$539.940');
        expect(resumen()).toHaveTextContent('Total$1.319.920');
        expect(screen.getByRole('link', { name: 'Revisar y reservar' })).toBeInTheDocument();
        expect(viajeGuardado()).toEqual({ destinoId: 'cusco', vueloId: 'v-cusco-1', hotelId: 'h-cusco-2', pasajeros: 2 });
    });

    test('E3 cambiar los pasajeros recalcula el total y quitar una opción la libera', async () => {
        const { usuario } = dibujarSitio('/destinos/cusco', { viaje: { destinoId: 'cusco', vueloId: 'v-cusco-1', hotelId: 'h-cusco-2' } });
        expect(await screen.findByText('Total')).toBeInTheDocument();

        await usuario.click(screen.getByRole('button', { name: 'Agregar uno: pasajeros' }));
        expect(resumen()).toHaveTextContent('Vuelos (3 pasajeros)$1.169.970');
        expect(resumen()).toHaveTextContent('Hotel (6 noches, 2 habitaciones)$1.079.880');

        await usuario.click(within(tarjeta(await hoteles(), 'Hotel Plaza de Armas')).getByRole('button', { name: 'Elegido · quitar' }));
        expect(resumen()).toHaveTextContent('Hotel: todavía no eliges uno');
        expect(viajeGuardado()).toMatchObject({ hotelId: null, pasajeros: 3 });
    });

    test('E4 los vuelos se pueden ordenar por fecha de salida sin volver a consultarlos', async () => {
        const { usuario } = dibujarSitio('/destinos/cusco');
        const numeros = async () => within(await vuelos()).getAllByRole('heading', { level: 3 }).map((titulo) => titulo.textContent);
        expect(await numeros()).toEqual(['Sky Airline · H2 1630', 'LATAM · LA2400', 'LATAM · LA2402']); // Menor precio
        await usuario.click(screen.getByRole('button', { name: 'Fecha de salida' }));
        expect(await numeros()).toEqual(['LATAM · LA2400', 'Sky Airline · H2 1630', 'LATAM · LA2402']);
    });

    test('E5 un destino que no existe muestra el 404 y no ofrece vuelos ni hoteles', async () => {
        dibujarSitio('/destinos/marte');
        expect(await screen.findByRole('heading', { level: 1, name: 'Destino no encontrado' })).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent('No existe el destino «marte».');
        expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Vuelos desde Santiago' })).not.toBeInTheDocument();
    });

    test('E6 si solo falla la API GraphQL, el aviso dice cuál falló y «Reintentar» la recupera', async () => {
        servidor.use(graphql.link('*/graphql').operation(() => new HttpResponse('Caído', { status: 503, headers: { 'Content-Type': 'text/plain' } }), { once: true }));
        const { usuario } = dibujarSitio('/destinos/lisboa');
        const aviso = await screen.findByRole('alert');
        expect(aviso).toHaveTextContent('Vuelos y hoteles · API GraphQL');
        expect(aviso).toHaveTextContent('(503)');
        expect(await screen.findByText('Portugués')).toBeInTheDocument(); // La ficha REST sí llegó

        await usuario.click(within(aviso).getByRole('button', { name: 'Reintentar' }));
        expect(within(await vuelos()).getAllByRole('article')).toHaveLength(3);
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    test('E7 sin conexión, los dos avisos explican que es un problema de red', async () => {
        cambiarSimulacion('sin-conexion');
        dibujarSitio('/destinos/tokio');
        await waitFor(() => expect(screen.getAllByText('Sin conexión con el servidor')).toHaveLength(2));
    });

    test('E8 elegir en otro destino reemplaza el viaje anterior y lo avisa', async () => {
        const { usuario } = dibujarSitio('/destinos/lisboa', { viaje: { destinoId: 'cusco', vueloId: 'v-cusco-1' } });
        expect(await screen.findByText(/Ya tienes un viaje armado a otro destino/)).toBeInTheDocument();
        await usuario.click(within(tarjeta(await vuelos(), 'TP0108')).getByRole('button', { name: 'Elegir vuelo' }));
        expect(screen.getByText('Elegiste el vuelo TP0108. Tu viaje anterior se reemplazó por este.')).toBeInTheDocument();
        expect(viajeGuardado()).toMatchObject({ destinoId: 'lisboa', vueloId: 'v-lisboa-1', hotelId: null });
    });
});
