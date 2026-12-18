// Start the API and built workspace from the same origin.
process.env.NODE_ENV = 'production';
const { validateProductionEnvironment, checkDatabaseReadiness } = await import('./production.js');
validateProductionEnvironment();
await checkDatabaseReadiness();
await import('./index.js');
