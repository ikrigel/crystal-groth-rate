/**
 * ESLint flat config: Next.js core-web-vitals rules plus TypeScript defaults.
 */
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

const config = [...nextVitals, ...nextTs, { ignores: [".next/**", "node_modules/**"] }];
export default config;
