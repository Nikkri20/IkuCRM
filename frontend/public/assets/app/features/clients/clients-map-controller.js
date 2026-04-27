import {
  createRussianMap,
  ensureRegionMapVendorLoaded
} from "../../../vendor/maps/russia/region-map-vendor-runtime.js";
import {
  getClientProfileStore,
  getClientsListStateOwner,
  getClientsListStore
} from "./clients-store-access.js";
import { syncStateSlicePatch } from "../../runtime/state-slice-utils.js";

function getViewportRatio(viewPort) {
  if (typeof viewPort !== "string") {
    return 620 / 1134;
  }

  const dimensions = viewPort.trim().split(/\s+/);
  const width = Number(dimensions[2]) || 1134;
  const height = Number(dimensions[3]) || 620;

  if (!width || !height) {
    return 620 / 1134;
  }

  return height / width;
}

function getRegionMapCanvas(container) {
  return container?.closest(".clients-map-card__canvas") || container;
}

function getRegionMapDimensions(container, mapData) {
  const canvas = getRegionMapCanvas(container);
  const canvasRect = canvas?.getBoundingClientRect?.() || { width: 0, height: 0 };
  const canvasStyles = canvas ? window.getComputedStyle(canvas) : null;
  const horizontalPadding = canvasStyles
    ? (parseFloat(canvasStyles.paddingLeft) || 0) + (parseFloat(canvasStyles.paddingRight) || 0)
    : 0;
  const verticalPadding = canvasStyles
    ? (parseFloat(canvasStyles.paddingTop) || 0) + (parseFloat(canvasStyles.paddingBottom) || 0)
    : 0;
  const maxWidth = Math.max(320, Math.round((canvasRect.width || container.clientWidth || 760) - horizontalPadding));
  const maxHeight = Math.max(360, Math.round((canvasRect.height || container.clientHeight || 480) - verticalPadding));
  const ratio = getViewportRatio(mapData?.viewPort);
  let width = maxWidth;
  let height = Math.round(width * ratio);

  if (height > maxHeight) {
    height = maxHeight;
    width = Math.max(320, Math.round(height / ratio));
  }

  return {
    canvas,
    width,
    height,
    sizeKey: width + "x" + height
  };
}

function syncRegionMapState(state, mapFeature) {
  const clientsListStore = getClientsListStore(state);
  if (!clientsListStore.regionMap || !clientsListStore.regionMap.regions) {
    return;
  }

  mapFeature.syncMapRegionStates(
    clientsListStore.regionMap.regions,
    {
      selectedRegionIdent: clientsListStore.selectedRegionIdent,
      hoveredRegionIdent: clientsListStore.hoveredRegionIdent,
      clientCounts: clientsListStore.regionCountsMap
    },
    mapFeature.getRegionMapPalette()
  );
}

function invalidateRegionMapCache(state) {
  const clientsListStore = getClientsListStore(state);
  clientsListStore.regionMap = null;
  clientsListStore.regionMapSizeKey = "";
}

function disconnectRegionMapObserver(state) {
  const clientsListStore = getClientsListStore(state);
  clientsListStore.regionMapResizeObserver?.disconnect();
  clientsListStore.regionMapResizeObserver = null;
  clientsListStore.regionMapObservedElement = null;
}

function ensureRegionCatalogIncludesMapRegions(state, mapRegions) {
  const clientsListStore = getClientsListStore(state);
  const clientsListStateOwner = getClientsListStateOwner(state);
  const currentRegions = Array.isArray(clientsListStore.regionCatalog)
    ? clientsListStore.regionCatalog
    : [];
  const regionByIdent = new Map();

  (Array.isArray(mapRegions) ? mapRegions : []).forEach((region) => {
    if (!region?.ident || !region?.name) {
      return;
    }

    regionByIdent.set(region.ident, {
      ident: region.ident,
      name: region.name
    });
  });

  currentRegions.forEach((region) => {
    if (!region?.ident || !region?.name) {
      return;
    }

    regionByIdent.set(region.ident, {
      ident: region.ident,
      name: region.name
    });
  });

  if (regionByIdent.size === currentRegions.length) {
    return;
  }

  syncStateSlicePatch(clientsListStore, clientsListStateOwner, {
    regionCatalog: [...regionByIdent.values()]
  });
  clientsListStore._clientsDerivedCache = null;
  clientsListStateOwner._clientsDerivedCache = null;
}

async function ensureRegionMapRender(options) {
  const {
    containerId,
    isClientsTab,
    mapFeature,
    onSelect,
    onHover,
    onHoverClear,
    state
  } = options;
  const clientProfileStore = getClientProfileStore(state);
  const clientsListStore = getClientsListStore(state);

  if (!isClientsTab || clientProfileStore.selectedClientId) {
    return;
  }

  try {
    await ensureRegionMapVendorLoaded();
  } catch (error) {
    console.error("Failed to load region map vendor.", error);
    return;
  }

  const mapData = mapFeature.getRussiaRegionsData();
  const container = document.getElementById(containerId);

  if (!container || !mapData.regions.length) {
    return;
  }

  ensureRegionCatalogIncludesMapRegions(state, mapData.regions);

  const { canvas, width, height, sizeKey } = getRegionMapDimensions(container, mapData);

  if (window.ResizeObserver && canvas && clientsListStore.regionMapObservedElement !== canvas) {
    disconnectRegionMapObserver(state);
    clientsListStore.regionMapResizeObserver = new window.ResizeObserver(() => {
      if (getClientProfileStore(state).selectedClientId) {
        return;
      }
      window.clearTimeout(clientsListStore.regionMapResizeTimer);
      clientsListStore.regionMapResizeTimer = window.setTimeout(() => {
        if (getClientProfileStore(state).selectedClientId) {
          return;
        }
        invalidateRegionMapCache(state);
        ensureRegionMapRender(options);
      }, clientsListStore.regionContextAnimating ? 140 : 90);
    });
    clientsListStore.regionMapResizeObserver.observe(canvas);
    clientsListStore.regionMapObservedElement = canvas;
  }

  if (clientsListStore.regionMap && clientsListStore.regionMapSizeKey === sizeKey && container.childElementCount > 0) {
    syncRegionMapState(state, mapFeature);
    return;
  }

  container.innerHTML = "";
  container.onmousemove = (event) => {
    if (!event.target.closest || !event.target.closest("[data-region-ident]")) {
      onHoverClear();
    }
  };
  container.onmouseleave = () => {
    onHoverClear(true);
  };

  clientsListStore.regionMap = createRussianMap({
    viewPort: mapData.viewPort,
    mapId: containerId,
    width,
    height,
    disableInternalStateSync: true,
    defaultAttr: mapFeature.getRegionMapPalette().defaultAttr,
    mouseMoveAttr: mapFeature.getRegionMapPalette().defaultAttr,
    onMouseClick() {
      if (this.region && this.region.ident) {
        onSelect(this.region.ident);
      }
    },
    onMouseMove() {
      if (this.region && this.region.ident) {
        onHover(this.region.ident);
      }
    },
    onMouseOut() {
      onHoverClear();
    }
  }, mapFeature.cloneRussiaRegions(mapData.regions, {
    viewPort: mapData.viewPort
  }));
  clientsListStore.regionMapSizeKey = sizeKey;

  if (clientsListStore.regionMap && clientsListStore.regionMap.regions) {
    clientsListStore.regionMap.regions.forEach((region) => {
      const clientCount = clientsListStore.regionCountsMap[region.ident] || 0;
      const regionTitle = `${region.name} - ${clientCount} клиентов`;
      mapFeature.wireMapRegion(region, { onSelect }, regionTitle);
    });
  }

  syncRegionMapState(state, mapFeature);
}

const clientsMapController = {
  disconnectRegionMapObserver,
  ensureRegionMapRender,
  ensureRegionCatalogIncludesMapRegions,
  invalidateRegionMapCache,
  syncRegionMapState
};

export {
  clientsMapController,
  disconnectRegionMapObserver,
  ensureRegionMapRender,
  ensureRegionCatalogIncludesMapRegions,
  invalidateRegionMapCache,
  syncRegionMapState
};
