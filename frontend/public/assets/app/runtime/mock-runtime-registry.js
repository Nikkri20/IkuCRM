let registeredMockData = {};

function registerMockData(mockData) {
  registeredMockData = mockData && typeof mockData === "object"
    ? mockData
    : {};
}

function getRegisteredMockData() {
  return registeredMockData;
}

export { getRegisteredMockData, registerMockData };
