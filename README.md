# Pruebas unitarias de Rumbo Austral — Semana 6

> **Sitio publicado:** https://dcarvajal99.github.io/pruebas-unitarias-diego-carvajal-pfy2202/
> **Repositorio:** https://github.com/dcarvajal99/pruebas-unitarias-diego-carvajal-pfy2202

Actividad formativa «Desarrollando y ejecutando pruebas unitarias» de la asignatura **Desarrollo
Frontend II (PFY2202)**, Duoc UC. Exp 3 — Semana 6.

Parte de **Rumbo Austral**, la agencia de viajes de la Semana 5 (React 19, React Router 7, Tailwind
CSS 4 y Vite): destinos desde una API REST y vuelos, hoteles y reservas desde una API GraphQL con
Apollo Client, ambas simuladas con Mock Service Worker (MSW). Esta semana se le agregó un conjunto
de **pruebas unitarias y de componentes con Jest y React Testing Library**, con **MSW** respondiendo
todas las integraciones con el backend.

## Resultado

`npm run test:cobertura` corre **82 pruebas en 11 archivos** y mide la cobertura de `src/`:

| Aspecto | Cobertura | Mínimo pedido |
|---|---|---|
| Sentencias (Stmts) | **96,42%** (540 de 560) | 50% |
| Funciones (Funcs) | **96,74%** (208 de 215) | 50% |
| Líneas (Lines) | **98,04%** (451 de 460) | 50% |
| Ramas (Branch) | 93,83% (426 de 454) | — |

El mínimo del 50% está configurado como umbral en `jest.config.js`: si la cobertura bajara, el
comando falla.

## Qué pide la actividad y cómo se resolvió

| Pide la actividad | Cómo se resolvió |
|---|---|
| Partir de la agencia de viajes de la evaluación sumativa anterior | Mismo código de la Semana 5; las 54 pruebas que tenía con Vitest se migraron a Jest |
| Usar Jest para las pruebas unitarias | Jest 30 con `babel-jest` (`jest.config.js`, `babel.config.cjs`) |
| Usar React Testing Library | Páginas y componentes dibujados con `render` y `renderHook`, buscados por rol y texto, y usados con `user-event` |
| MSW para las respuestas mock de todas las integraciones con el backend | Un servidor MSW compartido (`pruebas/servidor.js`) con los mismos handlers del sitio: `GET /api/destinos`, `GET /api/destinos/:id`, la consulta GraphQL `OpcionesDeViaje` y la mutación `Reservar` |
| Cobertura de al menos 50% en sentencias, funciones y líneas | 96%, 97% y 98% (tabla de arriba) |
| Repositorio `pruebas-unitarias-nombre-apellido-siglaCurso` | Este repositorio, también publicado en GitHub Pages |

## Configuración de las pruebas

| Archivo | Qué hace |
|---|---|
| `jest.config.js` | Entorno `jest-fixed-jsdom` (el DOM de jsdom con `fetch` de Node, el que recomienda MSW), archivos de `pruebas/`, cobertura de `src/` y umbral del 50% |
| `babel.config.cjs` | Traduce JSX y módulos para Jest, y reemplaza `import.meta.env` (sintaxis de Vite que Jest no conoce) con un pequeño plugin propio |
| `pruebas/configuracion.js` | Antes de cada archivo: `@testing-library/jest-dom`, el servidor MSW y un estado limpio en cada prueba (servidor normal, datos originales, cachés y almacenamiento vacíos) |
| `pruebas/servidor.js` | `setupServer` de MSW con los handlers del sitio. Una prueba puede cambiar una respuesta con `servidor.use(...)` |
| `pruebas/sitio.jsx` | Dibuja el sitio completo (rutas, Apollo y el viaje en armado) en un `MemoryRouter`, en la dirección que elige cada prueba |

Algunas dependencias de MSW se publican solo como módulos ESM; `transformIgnorePatterns` deja que
Babel las traduzca. Las versiones elegidas funcionan con Node 20 (Babel 7 y jest-dom 6.9, porque
Babel 8 y jest-dom 6.10 exigen Node 22).

## Las pruebas

La [matriz de casos](pruebas/matriz-de-casos.md) relaciona cada caso con lo que debe ver la persona,
el módulo responsable y la prueba que lo comprueba.

| Archivo | Tipo | Qué prueba |
|---|---|---|
| `destinos.test.jsx` | Componente (RTL) | Carga, listado, filtro por región, región inexistente, error 500 con reintento y «Actualizar» |
| `destino.test.jsx` | Componente (RTL) | Ficha REST y opciones GraphQL; elegir vuelo y hotel, total, pasajeros, orden, 404, falla solo de GraphQL, sin conexión y reemplazo del viaje |
| `mi-viaje.test.jsx` | Componente (RTL) | Viaje vacío o incompleto, reserva confirmada, sin cupo y falla de red con reintento |
| `sitio.test.jsx` | Componente (RTL) | `App` con la subcarpeta de Pages, navegación, página no encontrada, panel de pruebas, indicador de actividad y componentes reutilizables |
| `useConsulta.test.jsx` | Hook (RTL `renderHook`) | Estados de una consulta REST: carga, error, reintento, actualizar, respaldo y caché |
| `useOpcionesDeViaje.test.jsx` | Hook (RTL) | Consulta GraphQL: espera, cambio de destino durante la espera, salir de la vista, fallo y reintento, volver |
| `rest.test.js` | Unitaria + MSW | Cliente REST: respuestas, 404, 500, red, tiempo, cancelación y espera al mock |
| `graphql.test.js` | Unitaria + MSW | Apollo contra el esquema: consulta, selección de campos, validación, caché, mutación y errores |
| `cache.test.js` | Unitaria | Caché REST: vigencia, petición compartida, cancelación y respaldo |
| `viaje.test.js` | Unitaria | Reglas del viaje (noches, habitaciones, disponibilidad, total) y plan en armado |
| `rutas.test.jsx` | Unitaria | Qué ruta atiende cada dirección y las páginas publicadas |

Un ejemplo de prueba de componente: abre Cusco, elige un vuelo y un hotel como lo haría una persona
y revisa el resumen. Los datos los entrega MSW, igual que en el sitio.

```jsx
test('E2 elegir vuelo y hotel arma el viaje: revisa las fechas del hotel y calcula el total', async () => {
    const { usuario } = dibujarSitio('/destinos/cusco');
    await usuario.click(within(tarjeta(await vuelos(), 'LA2400')).getByRole('button', { name: 'Elegir vuelo' }));
    expect(screen.getByText('Elegiste el vuelo LA2400.')).toBeInTheDocument();
    // Tambo del Valle recibe huéspedes desde enero: no sirve para un vuelo de diciembre.
    expect(tarjeta(await hoteles(), 'Tambo del Valle')).toHaveTextContent('No disponible en tus fechas');
    await usuario.click(within(tarjeta(await hoteles(), 'Hotel Plaza de Armas')).getByRole('button', { name: 'Elegir hotel' }));
    expect(resumen()).toHaveTextContent('Total$1.319.920');
});
```

Lo que queda sin cubrir es poco y está a la vista en el informe: algunas ramas de errores muy raros
(una respuesta GraphQL ilegible, un 4xx distinto de 404) y `main.jsx` y `mocks/browser.js`, que solo
corren en el navegador (registran el Service Worker) y se excluyen de la medición. El arranque en
el navegador lo cubren las pruebas de Playwright.

## Cómo ejecutarlo

Requiere Node.js 20.19 o superior.

```bash
npm install
npm test                   # 82 pruebas con Jest y React Testing Library
npm run test:cobertura     # lo mismo, con el informe de cobertura (en la terminal y en cobertura/index.html)
npm run dev                # abre http://localhost:5173/pruebas-unitarias-diego-carvajal-pfy2202/
```

Otros comandos:

```bash
npm run build              # versión publicable en dist/
npm run lint               # revisa el código con oxlint
npx playwright install chromium firefox   # una vez, para las pruebas de navegadores
npm run test:navegadores   # recorrido completo en Chromium y Firefox (Playwright)
npm run deploy             # publica dist/ en la rama gh-pages
```

## Estructura

```
pruebas-unitarias-diego-carvajal-pfy2202/
├── jest.config.js           Configuración de Jest y umbral de cobertura
├── babel.config.cjs         Babel para Jest (JSX, módulos e import.meta.env)
├── pruebas/                 Pruebas con Jest y RTL, servidor MSW, ayudantes y matriz de casos
├── navegadores/             Pruebas del recorrido con Playwright
├── capturas/                Evidencias de la entrega
└── src/
    ├── mocks/               Backend simulado: datos, handlers REST y GraphQL, esquema y simulación
    ├── api/                 Cliente HTTP, caché REST y contador de peticiones
    ├── graphql/             Cliente de Apollo, operaciones y traducción de errores
    ├── plan/                Viaje en armado (funciones puras, contexto y proveedor)
    ├── hooks/               useConsulta, useOpcionesDeViaje, useExterno, useTituloPagina
    ├── paginas/             Destinos, Destino, MiViaje y NoEncontrada
    ├── componentes/         Plantilla, Cabecera, tarjetas, ResumenViaje, Cargando, MensajeError...
    └── utilidades/          Reglas del viaje, destinos, formato y estilos
```

## Verificación

- `npm run test:cobertura`: 82 pruebas pasan; 96,42% de sentencias, 96,74% de funciones y 98,04% de
  líneas. La salida no muestra advertencias de React ni errores en consola.
- `npm test` en un clon limpio con npm 10: instala y pasa sin cambios.
- `oxlint` sin avisos y `npm audit` sin vulnerabilidades (se fijaron `glob` y `minimatch` en versiones
  corregidas mediante `overrides`, porque Jest traía versiones con alertas).
- Playwright: el recorrido completo pasa en Chromium y Firefox contra el sitio publicado.

## Capturas

En `capturas/`:

| Archivo | Qué muestra |
|---|---|
| `01-cobertura-general.png` | Informe de cobertura de Jest (`cobertura/index.html`): 96,42% de sentencias, 96,74% de funciones y 98,04% de líneas |
| `02-cobertura-paginas.png` | Detalle de `src/paginas`: las páginas, probadas con React Testing Library, llegan al 100% de líneas |
| `03-sitio-destino.png` | El sitio publicado: Cusco con un vuelo y un hotel elegidos y el total |
| `04-sitio-reserva.png` | El sitio publicado: la reserva confirmada por la mutación GraphQL |

## Autor

Diego Carvajal — Desarrollo Frontend II (PFY2202), Duoc UC.
