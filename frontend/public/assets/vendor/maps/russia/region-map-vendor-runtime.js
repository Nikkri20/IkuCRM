import { loadClassicScripts } from "../../../entries/shared/load-classic-scripts.js";

const EMPTY_RUSSIA_REGIONS_DATA = Object.freeze({
  viewPort: "-65 0 1134 620",
  regions: []
});

let pendingRegionMapVendor = null;

function readRegionMapVendorGlobals() {
  if (typeof window === "undefined") {
    return null;
  }

  return {
    Raphael: window.Raphael,
    RussianMap: window.RussianMap,
    regionsData: window.IKU_RUSSIA_REGIONS_DATA || EMPTY_RUSSIA_REGIONS_DATA
  };
}

function resolveRegionMapScriptUrls() {
  return [
    new URL("./raphael-min.js", import.meta.url).href,
    new URL("./engine.js", import.meta.url).href,
    new URL("./regions-data.js", import.meta.url).href
  ];
}

function getRegionMapVendorSync() {
  const vendor = readRegionMapVendorGlobals();

  if (!vendor?.Raphael || !vendor?.RussianMap) {
    return null;
  }

  return vendor;
}

async function ensureRegionMapVendorLoaded() {
  if (pendingRegionMapVendor) {
    return pendingRegionMapVendor;
  }

  pendingRegionMapVendor = (async () => {
    await loadClassicScripts(resolveRegionMapScriptUrls());

    const vendor = getRegionMapVendorSync();

    if (!vendor) {
      throw new Error("Region map vendor failed to initialize.");
    }

    return vendor;
  })();

  return pendingRegionMapVendor;
}

function createRussianMap(config, regions) {
  const vendor = getRegionMapVendorSync();

  if (!vendor?.RussianMap) {
    throw new Error("RussianMap vendor is not loaded.");
  }

  return new vendor.RussianMap(config, regions);
}

function getRussiaRegionsDataFromVendor() {
  return getRegionMapVendorSync()?.regionsData || EMPTY_RUSSIA_REGIONS_DATA;
}

export {
  createRussianMap,
  ensureRegionMapVendorLoaded,
  getRegionMapVendorSync,
  getRussiaRegionsDataFromVendor,
  resolveRegionMapScriptUrls
};
