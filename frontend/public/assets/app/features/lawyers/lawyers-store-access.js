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

function getLawyersBoardStore(component) {
  const resolvedComponent = findStateSliceOwner(component, (scope) => Boolean(scope?.lawyersBoardStore));
  return resolvedComponent.lawyersBoardStore || resolvedComponent;
}

function getInviteLawyerStore(component) {
  const resolvedComponent = findStateSliceOwner(component, (scope) => Boolean(scope?.inviteLawyerStore));
  return resolvedComponent.inviteLawyerStore || resolvedComponent;
}

export {
  getInviteLawyerStore,
  getLawyersBoardStore
};
