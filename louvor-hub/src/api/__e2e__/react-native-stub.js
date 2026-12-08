// Stub mínimo de react-native para rodar o cliente Supabase no Node.
module.exports = { Platform: { OS: 'web' }, AppState: { addEventListener: () => ({ remove() {} }) } };
