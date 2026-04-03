function defineStateSliceAliases(target, store, keys) {
  (Array.isArray(keys) ? keys : []).forEach((key) => {
    let localValue = target[key];
    Object.defineProperty(target, key, {
      enumerable: true,
      configurable: true,
      get() {
        return store[key] !== undefined ? store[key] : localValue;
      },
      set(value) {
        localValue = value;
        store[key] = value;
      }
    });
  });
}

function createStateSlice(initialState) {
  return {
    ...(initialState && typeof initialState === "object" ? initialState : {})
  };
}

function syncStateSliceValue(store, owner, key, value) {
  if (owner && typeof owner === "object") {
    owner[key] = value;
  }

  if (store && typeof store === "object") {
    store[key] = value;
  }
}

function syncStateSlicePatch(store, owner, patch) {
  Object.entries(patch && typeof patch === "object" ? patch : {}).forEach(([key, value]) => {
    syncStateSliceValue(store, owner, key, value);
  });
}

export {
  createStateSlice,
  defineStateSliceAliases,
  syncStateSlicePatch,
  syncStateSliceValue
};
