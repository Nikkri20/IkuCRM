function resolveComponent(component) {
  return component && typeof component === "object" ? component : {};
}

function findStateSliceOwner(component, predicate) {
  const resolvedComponent = resolveComponent(component);
  if (predicate(resolvedComponent)) {
    return resolvedComponent;
  }

  const candidateElements = [
    resolvedComponent.$root,
    resolvedComponent.$el,
    typeof document !== "undefined" ? document.body : null
  ];

  for (const element of candidateElements) {
    const dataStack = Array.isArray(element?._x_dataStack) ? element._x_dataStack : [];
    const matchingScope = dataStack.find((scope) => predicate(scope));
    if (matchingScope) {
      return matchingScope;
    }
  }

  return resolvedComponent;
}

function getClientsListStore(component) {
  const resolvedComponent = findStateSliceOwner(component, (scope) => Boolean(scope?.clientsListStore));
  return resolvedComponent.clientsListStore || resolvedComponent;
}

function getClientsListStateOwner(component) {
  return findStateSliceOwner(component, (scope) => Boolean(scope?.clientsListStore));
}

function getClientProfileStore(component) {
  const resolvedComponent = findStateSliceOwner(component, (scope) => Boolean(scope?.clientProfileStore));
  return resolvedComponent.clientProfileStore || resolvedComponent;
}

function getClientProfileStateOwner(component) {
  return findStateSliceOwner(component, (scope) => Boolean(scope?.clientProfileStore));
}

function getDocumentsStore(component) {
  const resolvedComponent = findStateSliceOwner(component, (scope) => Boolean(scope?.documentsStore));
  return resolvedComponent.documentsStore || resolvedComponent;
}

function getDocumentsStateOwner(component) {
  return findStateSliceOwner(component, (scope) => Boolean(scope?.documentsStore));
}

function getTasksStore(component) {
  const resolvedComponent = findStateSliceOwner(component, (scope) => Boolean(scope?.tasksStore));
  return resolvedComponent.tasksStore || resolvedComponent;
}

function getTasksStateOwner(component) {
  return findStateSliceOwner(component, (scope) => Boolean(scope?.tasksStore));
}

function getCreateClientStore(component) {
  const resolvedComponent = findStateSliceOwner(component, (scope) => Boolean(scope?.createClientStore));
  return resolvedComponent.createClientStore || resolvedComponent;
}

function getCreateClientStateOwner(component) {
  return findStateSliceOwner(component, (scope) => Boolean(scope?.createClientStore));
}

export {
  getClientProfileStore,
  getClientProfileStateOwner,
  getClientsListStore,
  getClientsListStateOwner,
  getCreateClientStore,
  getCreateClientStateOwner,
  getDocumentsStore,
  getDocumentsStateOwner,
  getTasksStore,
  getTasksStateOwner
};
