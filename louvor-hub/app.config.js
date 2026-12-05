// Completa o app.json com valores do .env (ID do projeto EAS para o push).
module.exports = ({ config }) => ({
  ...config,
  extra: {
    ...config.extra,
    eas: { projectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID || undefined },
  },
});
