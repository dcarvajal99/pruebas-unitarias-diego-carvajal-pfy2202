// Ayudante de las pruebas de componentes: dibuja el sitio completo (rutas, Apollo y el viaje en
// armado) en la dirección pedida, con React Testing Library. MemoryRouter reemplaza al
// BrowserRouter del navegador: la dirección vive en memoria y cada prueba elige dónde parte.
// Las APIs REST y GraphQL las responde MSW (pruebas/servidor.js), como en el sitio publicado.
import { ApolloProvider } from '@apollo/client/react';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { crearClienteGraphQL } from '../src/graphql/cliente.js';
import PlanProvider from '../src/plan/PlanProvider.jsx';
import AppRoutes from '../src/rutas/AppRoutes.jsx';

// `ruta` puede ser una lista: el historial del navegador, que termina en la página abierta.
// `viaje`: un viaje guardado en el navegador antes de abrir el sitio (como si viniera de otra visita).
export function dibujarSitio(ruta = '/', { viaje } = {}) {
    const historial = Array.isArray(ruta) ? ruta : [ruta];
    if (viaje) localStorage.setItem('rumbo-austral-viaje', JSON.stringify({ pasajeros: 2, vueloId: null, hotelId: null, ...viaje }));
    const usuario = userEvent.setup();
    const resultado = render(
        <MemoryRouter initialEntries={historial} initialIndex={historial.length - 1}>
            <ApolloProvider client={crearClienteGraphQL()}>
                <PlanProvider>
                    <AppRoutes />
                </PlanProvider>
            </ApolloProvider>
        </MemoryRouter>,
    );
    return { usuario, ...resultado };
}

// El viaje que quedó guardado en el navegador.
export const viajeGuardado = () => JSON.parse(localStorage.getItem('rumbo-austral-viaje') ?? 'null');
