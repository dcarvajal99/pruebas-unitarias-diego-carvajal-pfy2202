// Casos M: Mi viaje (paginas/MiViaje.jsx) con React Testing Library. El resumen usa la API REST
// (nombre del destino) y la GraphQL (vuelo y hotel); «Confirmar reserva» envía la mutación
// `reservar`, simulada por MSW. Ver pruebas/matriz-de-casos.md.
import { screen, within } from '@testing-library/react';
import { HttpResponse, graphql } from 'msw';
import { servidor } from './servidor.js';
import { dibujarSitio, viajeGuardado } from './sitio.jsx';

const confirmar = () => screen.findByRole('button', { name: 'Confirmar reserva' });

describe('Mi viaje', () => {
    test('M1 sin viaje armado invita a elegir un destino', async () => {
        dibujarSitio('/mi-viaje');
        expect(await screen.findByText(/Todavía no armas un viaje/)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Ver los destinos' })).toHaveAttribute('href', '/');
    });

    test('M2 con solo un vuelo elegido pide elegir el hotel', async () => {
        dibujarSitio('/mi-viaje', { viaje: { destinoId: 'madrid', vueloId: 'v-madrid-1' } });
        expect(await screen.findByRole('heading', { name: 'Tu viaje a Madrid' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Elegir un hotel' })).toHaveAttribute('href', '/destinos/madrid');
        expect(screen.queryByRole('button', { name: 'Confirmar reserva' })).not.toBeInTheDocument();
    });

    test('M3 confirmar envía la reserva, muestra el código y vacía el viaje', async () => {
        const { usuario } = dibujarSitio('/mi-viaje', { viaje: { destinoId: 'cusco', vueloId: 'v-cusco-2', hotelId: 'h-cusco-1' } });
        expect(await screen.findByText('Total')).toBeInTheDocument();
        // 2 pasajeros × $329.990 + 7 noches × 1 habitación × $54.990
        expect(screen.getByRole('region', { name: 'Tu viaje a Cusco' })).toHaveTextContent('Total$1.044.910');

        await usuario.click(await confirmar());
        const reserva = await screen.findByRole('region', { name: 'Reserva confirmada' });
        expect(reserva).toHaveTextContent(/Código RA-\d+: viaje a Cusco para 2 pasajeros/);
        expect(reserva).toHaveTextContent('Casa Inti: 7 noches, 1 habitación');
        expect(viajeGuardado()).toBeNull();
        expect(screen.getByRole('link', { name: 'Mi viaje' })).toHaveTextContent(/^Mi viaje$/);
    });

    test('M4 si ya no queda cupo, lo explica sin «Reintentar» y ofrece cambiar la elección', async () => {
        // El vuelo v-madrid-3 tiene 1 asiento libre y el viaje guardado es para 2 pasajeros.
        const { usuario } = dibujarSitio('/mi-viaje', { viaje: { destinoId: 'madrid', vueloId: 'v-madrid-3', hotelId: 'h-madrid-1' } });
        await usuario.click(await confirmar());
        const aviso = await screen.findByRole('alert');
        expect(aviso).toHaveTextContent('Reserva · API GraphQL');
        expect(aviso).toHaveTextContent('Ya no queda cupo');
        expect(aviso).toHaveTextContent('tiene 1 asientos libres y se pidieron 2');
        expect(within(aviso).queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();
        expect(within(aviso).getByRole('link', { name: 'Cambiar vuelo u hotel' })).toHaveAttribute('href', '/destinos/madrid');
    });

    test('M5 si la reserva no llega al servidor, avisa la falla de red y «Reintentar» la completa', async () => {
        servidor.use(graphql.link('*/graphql').mutation('Reservar', () => HttpResponse.error(), { once: true }));
        const { usuario } = dibujarSitio('/mi-viaje', { viaje: { destinoId: 'lisboa', vueloId: 'v-lisboa-1', hotelId: 'h-lisboa-2' } });
        await usuario.click(await confirmar());
        const aviso = await screen.findByRole('alert');
        expect(aviso).toHaveTextContent('Sin conexión con el servidor');

        await usuario.click(within(aviso).getByRole('button', { name: 'Reintentar' }));
        expect(await screen.findByRole('region', { name: 'Reserva confirmada' })).toBeInTheDocument();
    });
});
