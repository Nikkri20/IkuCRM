const pendingScripts = new Map();

function appendClassicScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = false;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Failed to load script: ${src}`));
    document.head.appendChild(script);
  });
}

export function loadClassicScript(src) {
  const normalizedSrc = String(src || "");

  if (!normalizedSrc) {
    return Promise.resolve();
  }

  if (pendingScripts.has(normalizedSrc)) {
    return pendingScripts.get(normalizedSrc);
  }

  const existingScript = document.querySelector(`script[src="${normalizedSrc}"]`);
  const promise = existingScript
    ? Promise.resolve()
    : appendClassicScript(normalizedSrc);

  pendingScripts.set(normalizedSrc, promise);
  return promise;
}

export async function loadClassicScripts(sources) {
  const normalizedSources = Array.isArray(sources) ? sources : [];

  for (let index = 0; index < normalizedSources.length; index += 1) {
    // Preserve the original execution order for legacy globals.
    await loadClassicScript(normalizedSources[index]);
  }
}
