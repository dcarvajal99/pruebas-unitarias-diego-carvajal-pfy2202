// Casos D: la página de destinos (paginas/Destinos.jsx) con React Testing Library. Los datos los
// entrega la API REST simulada por MSW. Ver pruebas/matriz-de-casos.md.
import { act, screen, waitFor, within } from '@testing-library/react';
import { cambiarRetardoBase, cambiarSimulacion } from '../src/mocks/simulacion.js';
import { dibujarSitio } from './sitio.jsx';

const listaDeDestinos = () => screen.findByRole('list', { name: 'Destinos' });
const tarjetas = (lista) => within(lista).getAllByRole('article');

describe('Página de destinos', () => {
    test('D1 mientras espera muestra «Cargando destinos…»; luego los 9 destinos con país y actividades', async () => {
        dibujarSitio('/');
        expect(await screen.findByText('Cargando destinos…')).toBeInTheDocument();

        const lista = await listaDeDestinos();
        expect(tarjetas(lista)).toHaveLength(9);
        expect(screen.getByText('9 destinos')).toBeInTheDocument();

        const cusco = tarjetas(lista)[0];
        expect(within(cusco).getByRole('heading', { name: 'Cusco' })).toBeInTheDocument();
        expect(within(cusco).getByText('Perú · Sudamérica')).toBeInTheDocument();
        expect(within(cusco).getByRole('list', { name: 'Actividades populares en Cusco' })).toHaveTextContent('Machu Picchu');
    });

    test('D2 el filtro por región usa las regiones de la respuesta y muestra solo esos destinos', async () => {
        const { usuario } = dibujarSitio('/');
        await listaDeDestinos();
        const europa = screen.getByRole('button', { name: /Europa/ });
        expect(europa).toHaveAttribute('aria-pressed', 'false');

        await usuario.click(europa);
        expect(europa).toHaveAttribute('aria-pressed', 'true');
        expect(tarjetas(await listaDeDestinos()).map((tarjeta) => within(tarjeta).getByRole('heading').textContent)).toEqual(['Madrid', 'Lisboa']);
        expect(screen.getByText('2 destinos en Europa')).toBeInTheDocument();

        await usuario.click(screen.getByRole('button', { name: /Todas/ }));
        expect(tarjetas(await listaDeDestinos())).toHaveLength(9);
    });

    test('D3 una región que no existe avisa y ofrece ver todos los destinos', async () => {
        const { usuario } = dibujarSitio('/?region=Antártica');
        expect(await screen.findByText('No tenemos destinos en «Antártica».')).toBeInTheDocument();
        await usuario.click(screen.getByRole('button', { name: 'Ver todos los destinos' }));
        expect(tarjetas(await listaDeDestinos())).toHaveLength(9);
    });

    test('D4 si el servidor falla, avisa el error 500 y «Reintentar» trae los destinos', async () => {
        cambiarSimulacion('error');
        const { usuario } = dibujarSitio('/');
        const aviso = await screen.findByRole('alert');
        expect(aviso).toHaveTextContent('El servidor tuvo un problema');
        expect(aviso).toHaveTextContent('(500)');

        act(() => cambiarSimulacion('normal')); // El panel de pruebas está dibujado y se actualiza
        await usuario.click(within(aviso).getByRole('button', { name: 'Reintentar' }));
        expect(tarjetas(await listaDeDestinos())).toHaveLength(9);
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    test('D5 «Actualizar» vuelve a pedir los destinos sin quitar los que ya se ven', async () => {
        const { usuario } = dibujarSitio('/');
        await listaDeDestinos();
        cambiarRetardoBase(50); // Para alcanzar a ver el estado de carga
        await usuario.click(screen.getByRole('button', { name: 'Actualizar' }));
        expect(screen.getByRole('button', { name: 'Actualizando…' })).toHaveAttribute('aria-disabled', 'true');
        expect(tarjetas(await listaDeDestinos())).toHaveLength(9);
        await waitFor(() => expect(screen.getByRole('button', { name: 'Actualizar' })).toBeInTheDocument());
    });
});
