import { getRussiaRegionsDataFromVendor } from "../../../vendor/maps/russia/region-map-vendor-runtime.js";

const DEFAULT_MAP_VIEWBOX = {
  width: 1134,
  height: 620
};

function getRussiaRegionsData() {
  return getRussiaRegionsDataFromVendor();
}

function resolveMapViewbox(viewPort) {
  const viewPortValue = typeof viewPort === "string" ? viewPort : "";
  const dimensions = viewPortValue.match(/-?\d+(?:\.\d+)?/g) || [];

  if (dimensions.length < 4) {
    return { ...DEFAULT_MAP_VIEWBOX };
  }

  return {
    width: Number(dimensions[2]) || DEFAULT_MAP_VIEWBOX.width,
    height: Number(dimensions[3]) || DEFAULT_MAP_VIEWBOX.height
  };
}

function getShapeBounds(shapeDefinition) {
  if (typeof shapeDefinition !== "string") {
    return null;
  }

  const coordinates = shapeDefinition.match(/-?\d+(?:\.\d+)?/g) || [];

  if (coordinates.length < 4) {
    return null;
  }

  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;

  for (let index = 0; index < coordinates.length - 1; index += 2) {
    const x = Number(coordinates[index]);
    const y = Number(coordinates[index + 1]);

    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      continue;
    }

    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }

  if (
    !Number.isFinite(minX)
    || !Number.isFinite(maxX)
    || !Number.isFinite(minY)
    || !Number.isFinite(maxY)
  ) {
    return null;
  }

  return {
    minX,
    maxX,
    minY,
    maxY,
    width: maxX - minX,
    height: maxY - minY
  };
}

function isSuspiciousShape(shapeDefinition, mapViewbox) {
  const bounds = getShapeBounds(shapeDefinition);

  if (!bounds) {
    return false;
  }

  return (
    bounds.width >= mapViewbox.width * 0.7
    && bounds.height >= mapViewbox.height * 0.7
  );
}

function sanitizeShapeCollection(shapes, mapViewbox) {
  if (!Array.isArray(shapes)) {
    return undefined;
  }

  const safeShapes = shapes.filter((shapeDefinition) => (
    !isSuspiciousShape(shapeDefinition, mapViewbox)
  ));

  return safeShapes.length ? safeShapes : undefined;
}

function sanitizeRegionGeometry(region, mapViewbox) {
  return {
    ...region,
    paths: sanitizeShapeCollection(region.paths, mapViewbox),
    polygons: sanitizeShapeCollection(region.polygons, mapViewbox)
  };
}

function cloneRussiaRegions(regions, options) {
  const mapViewbox = resolveMapViewbox(options && options.viewPort);

  return regions.map((region) => sanitizeRegionGeometry({
    ident: region.ident,
    name: region.name,
    attr: region.attr ? { ...region.attr } : undefined,
    paths: region.paths ? [...region.paths] : undefined,
    polygons: region.polygons ? [...region.polygons] : undefined
  }, mapViewbox));
}

function createRegionCountMap(clients) {
  return clients.reduce((counts, client) => {
    if (client.regionIdent) {
      counts[client.regionIdent] = (counts[client.regionIdent] || 0) + 1;
    }

    return counts;
  }, {});
}

function getRegionMapPalette() {
  const styles = window.getComputedStyle(document.documentElement);
  const isDark = document.documentElement.classList.contains("theme-dark") || document.body?.classList.contains("theme-dark");
  const brand = styles.getPropertyValue("--brand").trim() || "#0fb1bc";
  const brandDark = styles.getPropertyValue("--brand-dark").trim() || brand;
  const neutralFill = isDark ? "#365884" : "#dce8f5";
  const neutralStroke = isDark ? "#182940" : "#b8c8dc";

  return {
    defaultAttr: {
      fill: neutralFill,
      opacity: 1,
      "fill-opacity": 1,
      "stroke-opacity": 1,
      stroke: neutralStroke,
      "stroke-width": isDark ? 1.15 : 1.28,
      "stroke-linejoin": "round"
    },
    hoverAttr: {
      fill: brand,
      opacity: 1,
      "fill-opacity": isDark ? 0.28 : 0.34,
      "stroke-opacity": 1,
      stroke: brandDark,
      "stroke-width": isDark ? 1.1 : 1.2,
      "stroke-linejoin": "round"
    },
    populatedAttr: {
      fill: brand,
      opacity: 1,
      "fill-opacity": isDark ? 0.2 : 0.24,
      "stroke-opacity": 1,
      stroke: neutralStroke,
      "stroke-width": isDark ? 1.15 : 1.28,
      "stroke-linejoin": "round"
    },
    activeAttr: {
      fill: brand,
      opacity: 1,
      "fill-opacity": 1,
      "stroke-opacity": 1,
      stroke: brandDark,
      "stroke-width": 1.2,
      "stroke-linejoin": "round"
    }
  };
}

function applyAttrToMapRegion(region, attr) {
  const shapes = getMapRegionShapes(region);

  for (let shapeIndex = 0; shapeIndex < shapes.length; shapeIndex += 1) {
    shapes[shapeIndex].attr(attr);
  }
}

function getMapRegionShapes(region) {
  const shapes = [];

  if (region.paths !== undefined) {
    for (let pathIndex = 0; pathIndex < region.paths.length; pathIndex += 1) {
      shapes.push(region.paths[pathIndex]);
    }
  }

  if (region.polygons !== undefined) {
    for (let polygonIndex = 0; polygonIndex < region.polygons.length; polygonIndex += 1) {
      shapes.push(region.polygons[polygonIndex]);
    }
  }

  return shapes.filter(Boolean);
}

function bringMapRegionToFront(region) {
  const shapes = getMapRegionShapes(region);

  for (let shapeIndex = 0; shapeIndex < shapes.length; shapeIndex += 1) {
    if (typeof shapes[shapeIndex].toFront === "function") {
      shapes[shapeIndex].toFront();
    }
  }
}

function getMaxClientCount(clientCounts) {
  return Object.values(clientCounts || {}).reduce((max, count) => {
    const normalizedCount = Number(count) || 0;
    return normalizedCount > max ? normalizedCount : max;
  }, 0);
}

function getPopulatedRegionAttr(clientCount, clientCounts, palette) {
  const maxCount = getMaxClientCount(clientCounts);

  if (!maxCount || !clientCount) {
    return palette.populatedAttr;
  }

  const normalized = Math.max(0, Math.min(1, clientCount / maxCount));
  const minOpacity = 0.16;
  const maxOpacity = 0.58;

  return {
    ...palette.populatedAttr,
    "fill-opacity": minOpacity + ((maxOpacity - minOpacity) * normalized)
  };
}

function getRegionVisualAttr(regionIdent, mapState, palette) {
  if (mapState.selectedRegionIdent !== "all" && regionIdent === mapState.selectedRegionIdent) {
    return palette.activeAttr;
  }

  if (mapState.hoveredRegionIdent && regionIdent === mapState.hoveredRegionIdent) {
    return palette.hoverAttr;
  }

  if (
    mapState.selectedRegionIdent === "all"
    && mapState.clientCounts
    && (mapState.clientCounts[regionIdent] || 0) > 0
  ) {
    return getPopulatedRegionAttr(
      mapState.clientCounts[regionIdent] || 0,
      mapState.clientCounts,
      palette
    );
  }

  return palette.defaultAttr;
}

function syncMapRegionStates(regions, mapState, palette) {
  if (!Array.isArray(regions)) {
    return;
  }

  const safeMapState = mapState || {};
  const selectedRegionIdent = safeMapState.selectedRegionIdent || "all";
  const hoveredRegionIdent = safeMapState.hoveredRegionIdent || null;
  const clientCounts = safeMapState.clientCounts || {};

  regions.forEach((region) => {
    region.attr = getRegionVisualAttr(region.ident, {
      selectedRegionIdent,
      hoveredRegionIdent,
      clientCounts
    }, palette);
    applyAttrToMapRegion(region, region.attr);
  });

  if (selectedRegionIdent !== "all") {
    const selectedRegion = regions.find((region) => region.ident === selectedRegionIdent);
    if (selectedRegion) {
      bringMapRegionToFront(selectedRegion);
    }
  }

  if (hoveredRegionIdent) {
    const hoveredRegion = regions.find((region) => region.ident === hoveredRegionIdent);
    if (hoveredRegion) {
      bringMapRegionToFront(hoveredRegion);
    }
  }
}

function wireMapShape(shape, region, handlers, titleText) {
  if (!shape || !shape.node) {
    return;
  }

  shape.node.style.cursor = "pointer";
  shape.node.style.outline = "none";
  shape.node.style.transition = "none";
  shape.node.setAttribute("data-region-ident", region.ident);
  shape.node.setAttribute("data-region-name", region.name);
  shape.node.setAttribute("aria-label", titleText || region.name);
  shape.node.setAttribute("role", "button");
  shape.node.setAttribute("tabindex", "0");
  shape.node.setAttribute("focusable", "true");

  const titleNode = document.createElementNS("http://www.w3.org/2000/svg", "title");
  titleNode.textContent = titleText || region.name;
  shape.node.appendChild(titleNode);

  shape.node.addEventListener("keydown", (event) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      handlers.onSelect?.(region.ident);
    }
  });
}

function wireMapRegion(region, handlers, titleText) {
  if (region.paths !== undefined) {
    for (let pathIndex = 0; pathIndex < region.paths.length; pathIndex += 1) {
      wireMapShape(region.paths[pathIndex], region, handlers, titleText);
    }
  }

  if (region.polygons !== undefined) {
    for (let polygonIndex = 0; polygonIndex < region.polygons.length; polygonIndex += 1) {
      wireMapShape(region.polygons[polygonIndex], region, handlers, titleText);
    }
  }
}

const regionMapService = {
  applyAttrToMapRegion,
  cloneRussiaRegions,
  createRegionCountMap,
  getMapRegionShapes,
  getRegionMapPalette,
  getRussiaRegionsData,
  syncMapRegionStates,
  wireMapRegion
};

export {
  applyAttrToMapRegion,
  cloneRussiaRegions,
  createRegionCountMap,
  getMapRegionShapes,
  getRegionMapPalette,
  getRussiaRegionsData,
  regionMapService,
  syncMapRegionStates,
  wireMapRegion
};
