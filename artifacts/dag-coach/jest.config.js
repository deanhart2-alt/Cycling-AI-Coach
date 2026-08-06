/** @type {import('jest').Config} */
export default {
  // Only run tests in the coach module — it's pure TypeScript with no React/Native deps
  testMatch: ['<rootDir>/coach/__tests__/**/*.test.ts'],
  testEnvironment: 'node',
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: {
        // Relax for test environment — coach module uses strict mode via tsconfig.json
        strict: true,
        moduleResolution: 'bundler',
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        paths: { '@/*': ['./*'] },
        baseUrl: '.',
      },
      diagnostics: { ignoreCodes: ['TS151001'] },
    }],
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
  },
  extensionsToTreatAsEsm: [],
};
