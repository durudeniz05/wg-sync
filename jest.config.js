// Unit-Tests der Kernlogik (src/core) mit ts-jest.
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  collectCoverageFrom: ['src/core/**/*.ts'],
};
