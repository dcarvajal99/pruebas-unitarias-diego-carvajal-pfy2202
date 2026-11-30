// Configuración de Jest: pruebas unitarias y de componentes (React Testing Library) con las
// respuestas del backend simuladas por MSW. `npm test` las corre; `npm run test:cobertura`
// además mide la cobertura y falla si baja del 50% en sentencias, funciones o líneas.
export default {
    // jsdom con fetch, Request y Response de Node: el entorno que recomienda MSW para Jest.
    testEnvironment: 'jest-fixed-jsdom',
    testMatch: ['<rootDir>/pruebas/**/*.test.{js,jsx}'],
    // jest-dom (toBeInTheDocument...) y el servidor MSW compartido, antes de cada archivo.
    setupFilesAfterEnv: ['<rootDir>/pruebas/configuracion.js'],
    // Jest no transforma node_modules, pero algunas dependencias de MSW solo se publican como
    // módulos ESM: esas sí pasan por Babel.
    transform: { '\\.m?jsx?$': 'babel-jest' },
    transformIgnorePatterns: ['/node_modules/(?!(rettime|until-async|@open-draft/deferred-promise)/)'],
    // Las hojas de estilo no se prueban: se reemplazan por un objeto vacío.
    moduleNameMapper: { '\\.css$': 'identity-obj-proxy' },
    collectCoverageFrom: [
        'src/**/*.{js,jsx}',
        // Arranque del navegador: registra el Service Worker y monta React; no corre en Node.
        '!src/main.jsx',
        '!src/mocks/browser.js',
    ],
    coverageDirectory: 'cobertura',
    coverageReporters: ['text', 'text-summary', 'html'],
    coverageThreshold: {
        global: { statements: 50, functions: 50, lines: 50 },
    },
};
