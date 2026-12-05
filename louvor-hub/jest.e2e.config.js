/** Testes de ponta a ponta contra um Supabase real (ambiente Node, fetch de verdade). */
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/src/**/__e2e__/**/*.test.ts'],
  transform: { '^.+\\.[jt]sx?$': ['babel-jest', { presets: ['babel-preset-expo'] }] },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^react-native$': '<rootDir>/src/api/__e2e__/react-native-stub.js',
  },
};
