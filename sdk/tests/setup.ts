// Jest setup file
global.fetch = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
});