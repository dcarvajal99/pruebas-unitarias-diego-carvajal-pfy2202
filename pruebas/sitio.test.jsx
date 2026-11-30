// Casos S (el sitio completo) y K (componentes reutilizables) con React Testing Library.
// Ver pruebas/matriz-de-casos.md.
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../src/App.jsx';
import { ErrorApi } from '../src/api/cliente.js';
import CargandoPagina from '../src/componentes/CargandoPagina.jsx';
import MensajeError from '../src/componentes/MensajeError.jsx';
import SelectorCantidad from '../src/componentes/SelectorCantidad.jsx';
import { crearClienteGraphQL } from '../src/graphql/cliente.js';
import { cambiarRetardoBase, obtenerSimulacion } from '../src/mocks/simulacion.js';
import { dibujarSitio } from './sitio.jsx';

describe('El sitio completo', () => {
    test('S1 App arma el BrowserRouter con la subcarpeta de GitHub Pages, Apollo y el viaje', async () => {
        window.history.pushState({}, '', '/pruebas-unitarias-diego-carvajal-pfy2202/destinos/tokio');
        render(<App clienteGraphQL={crearClienteGraphQL()} />);
        expect(await screen.findByRole('heading', { level: 1, name: 'Tokio' })).toBeInTheDocument();
        expect(await screen.findByRole('list', { name: 'Vuelos a Tokio' })).toBeInTheDocument();
        window.history.pushState({}, '', '/');
    });

    test('S2 se navega con enlaces sin recargar, y «Destinos» queda marcado también en el detalle', async () => {
        const { usuario } = dibujarSitio('/');
        await usuario.click(await screen.findByRole('link', { name: 'Ver vuelos y hoteles a Rapa Nui' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Rapa Nui' })).toBeInTheDocument();
        const menu = screen.getByRole('navigation', { name: 'Menú principal' });
        expect(within(menu).getByRole('link', { name: 'Destinos' })).toHaveClass('text-acento');

        await usuario.click(within(screen.getByRole('navigation', { name: 'Ruta de navegación' })).getByRole('link', { name: 'Destinos' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Elige tu próximo destino' })).toBeInTheDocument();
        expect(document.title).toBe('Destinos | Rumbo Austral');
    });

    test('S3 desde una dirección que no existe se puede volver a la página anterior', async () => {
        const { usuario } = dibujarSitio(['/destinos/cusco', '/destinos/cusco/vuelos']);
        expect(await screen.findByRole('heading', { level: 1, name: 'Página no encontrada' })).toBeInTheDocument();
        await usuario.click(screen.getByRole('button', { name: 'Volver a la página anterior' }));
        expect(await screen.findByRole('heading', { level: 1, name: 'Cusco' })).toBeInTheDocument();
    });

    test('S4 la página no encontrada muestra la dirección pedida', async () => {
        dibujarSitio('/vuelos-baratos');
        expect(await screen.findByRole('heading', { level: 1, name: 'Página no encontrada' })).toBeInTheDocument();
        expect(screen.getByText('/vuelos-baratos')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Ver los destinos' })).toBeInTheDocument();
        // Se llegó directo: no hay página anterior dentro del sitio
        expect(screen.queryByRole('button', { name: 'Volver a la página anterior' })).not.toBeInTheDocument();
    });

    test('S5 el panel de pruebas cambia la condición del servidor y vacía la caché', async () => {
        const { usuario } = dibujarSitio('/');
        await screen.findByRole('list', { name: 'Destinos' });
        await usuario.click(screen.getByText('Probar el servidor simulado'));
        await usuario.click(screen.getByRole('radio', { name: /Error del servidor/ }));
        expect(obtenerSimulacion()).toBe('error');
        expect(screen.getByText(/Probar el servidor simulado: Error del servidor/)).toBeInTheDocument();

        await usuario.click(screen.getByRole('radio', { name: /Normal/ }));
        await usuario.click(screen.getByRole('button', { name: 'Vaciar caché' }));
        expect(screen.getByText('Caché vaciada: la página vuelve a consultar al servidor.')).toBeInTheDocument();
        expect(await screen.findByText('9 destinos')).toBeInTheDocument();
    });

    test('S6 la cabecera avisa mientras hay peticiones en curso, y deja de avisar al terminar', async () => {
        cambiarRetardoBase(80);
        dibujarSitio('/destinos/madrid');
        expect(await screen.findByText('Consultando el servidor…')).toBeInTheDocument();
        await screen.findByRole('list', { name: 'Vuelos a Madrid' });
        await waitFor(() => expect(screen.queryByText('Consultando el servidor…')).not.toBeInTheDocument());
    });
});

describe('Componentes reutilizables', () => {
    test('K1 MensajeError explica cada tipo de error y ofrece reintentar solo cuando sirve', async () => {
        const usuario = userEvent.setup();
        const reintentar = jest.fn();
        const { rerender } = render(<MensajeError error={new ErrorApi('tiempo', 'El servidor no respondió en 8 segundos.')} respaldo onReintentar={reintentar} />);
        expect(screen.getByRole('alert')).toHaveTextContent('El servidor tarda demasiado');
        expect(screen.getByRole('alert')).toHaveTextContent('Mientras tanto, se muestran los últimos datos que se recibieron.');
        await usuario.click(screen.getByRole('button', { name: 'Reintentar' }));
        expect(reintentar).toHaveBeenCalledTimes(1);

        rerender(<MensajeError error={new ErrorApi('no-encontrado', 'No existe.')} onReintentar={reintentar} />);
        expect(screen.getByRole('alert')).toHaveTextContent('No encontramos lo que buscas');
        expect(screen.queryByRole('button', { name: 'Reintentar' })).not.toBeInTheDocument();

        rerender(<MensajeError error={new ErrorApi('desconocido', 'Algo raro.')} fuente="API de prueba" />);
        expect(screen.getByRole('alert')).toHaveTextContent('API de prueba');
        expect(screen.getByRole('alert')).toHaveTextContent('No pudimos leer la respuesta');
    });

    test('K2 SelectorCantidad no baja ni sube más allá de sus límites', async () => {
        const usuario = userEvent.setup();
        const restar = jest.fn();
        const sumar = jest.fn();
        render(<SelectorCantidad cantidad={1} nombre="pasajeros" puedeRestar={false} puedeSumar onRestar={restar} onSumar={sumar} />);
        await usuario.click(screen.getByRole('button', { name: 'Quitar uno: pasajeros' }));
        await usuario.click(screen.getByRole('button', { name: 'Agregar uno: pasajeros' }));
        expect(screen.getByRole('button', { name: 'Quitar uno: pasajeros' })).toHaveAttribute('aria-disabled', 'true');
        expect(restar).not.toHaveBeenCalled();
        expect(sumar).toHaveBeenCalledTimes(1);
    });

    test('K3 si una página tarda más de lo normal, el aviso de carga ofrece recargar', () => {
        jest.useFakeTimers();
        render(<CargandoPagina />);
        expect(screen.getByText('Cargando…')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Recargar la página' })).not.toBeInTheDocument();
        act(() => jest.advanceTimersByTime(6000));
        expect(screen.getByRole('button', { name: 'Recargar la página' })).toBeInTheDocument();
        jest.useRealTimers();
    });
});
