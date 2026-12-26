// Konfiguracja z app.json. Przy budowie makiety (BUDMAT_DEMO_BUILD=1) cały kod trafia do jednego pliku,
// żeby dało się go opublikować jako pojedynczą stronę (scripts/build-demo.mjs).
module.exports = ({ config }) => {
  if (process.env.BUDMAT_DEMO_BUILD !== '1') return config;
  return {
    ...config,
    plugins: config.plugins.map((p) => (p === 'expo-router' || (Array.isArray(p) && p[0] === 'expo-router') ? ['expo-router', { ...(Array.isArray(p) ? p[1] : {}), asyncRoutes: false }] : p)),
  };
};
