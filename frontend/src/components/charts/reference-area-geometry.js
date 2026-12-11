function toDate(value) {
  return value instanceof Date ? value : new Date(value);
}

function resolveXPixel(xScale, value, fallback) {
  if (value == null) {
    return fallback;
  }
  return xScale(toDate(value));
}

function resolveYPixel(yScale, value, fallback) {
  if (value == null) {
    return fallback;
  }
  return yScale(value);
}

function clampRectToPlot(rect, innerWidth, innerHeight) {
  const x1 = Math.max(0, rect.x);
  const y1 = Math.max(0, rect.y);
  const x2 = Math.min(innerWidth, rect.x + rect.width);
  const y2 = Math.min(innerHeight, rect.y + rect.height);
  const width = x2 - x1;
  const height = y2 - y1;
  if (width <= 0 || height <= 0) {
    return null;
  }
  return { x: x1, y: y1, width, height };
}

function isFullyInsidePlot(rect, innerWidth, innerHeight) {
  return (
    rect.x >= 0 &&
    rect.y >= 0 &&
    rect.x + rect.width <= innerWidth &&
    rect.y + rect.height <= innerHeight
  );
}

function rectFromEdges(left, right, top, bottom) {
  return {
    x: Math.min(left, right),
    y: Math.min(top, bottom),
    width: Math.abs(right - left),
    height: Math.abs(bottom - top),
  };
}

function resolveTimeRect(
  {
    innerWidth,
    innerHeight,
    x1,
    x2,
    y1,
    y2,
    xScale,
    yScale
  }
) {
  return rectFromEdges(
    resolveXPixel(xScale, x1, 0),
    resolveXPixel(xScale, x2, innerWidth),
    resolveYPixel(yScale, y1, 0),
    resolveYPixel(yScale, y2, innerHeight)
  );
}

/**
 * Bar charts: `x1`/`x2` select whole category slots and `y1`/`y2` are values.
 * On horizontal bars the value axis runs along x, so the rect is transposed.
 * Omitted value bounds run to the same ends as on a time chart — `y1` to the
 * top of the value range, `y2` to the bottom.
 */
function resolveBandRect(
  {
    innerWidth,
    innerHeight,
    x1,
    x2,
    y1,
    y2,
    yScale
  },
  band
) {
  const vertical = band.axis === "x";
  const categoryLength = vertical ? innerWidth : innerHeight;
  const categoryStart = x1 == null ? 0 : band.resolveCategory(x1, "start");
  const categoryEnd =
    x2 == null ? categoryLength : band.resolveCategory(x2, "end");
  if (categoryStart == null || categoryEnd == null) {
    return null;
  }
  if (vertical) {
    return rectFromEdges(
      categoryStart,
      categoryEnd,
      resolveYPixel(yScale, y1, 0),
      resolveYPixel(yScale, y2, innerHeight)
    );
  }
  return rectFromEdges(
    resolveYPixel(yScale, y1, innerWidth),
    resolveYPixel(yScale, y2, 0),
    categoryStart,
    categoryEnd
  );
}

/** Map data bounds to plot pixels for a reference rectangle. */
export function computeReferenceAreaRect(options) {
  const { innerWidth, innerHeight, ifOverflow = "hidden" } = options;

  if (innerWidth <= 0 || innerHeight <= 0) {
    return null;
  }

  const rect = options.band
    ? resolveBandRect(options, options.band)
    : resolveTimeRect(options);
  if (!rect || rect.width <= 0 || rect.height <= 0) {
    return null;
  }

  if (ifOverflow === "visible") {
    return rect;
  }

  if (ifOverflow === "discard") {
    return isFullyInsidePlot(rect, innerWidth, innerHeight) ? rect : null;
  }

  return clampRectToPlot(rect, innerWidth, innerHeight);
}

/** Inclusive data range for axis label highlighting. */
export function resolveReferenceDataRange(y1, y2, domain) {
  const dMin = Math.min(domain[0], domain[1]);
  const dMax = Math.max(domain[0], domain[1]);
  const low = y1 ?? dMin;
  const high = y2 ?? dMax;
  return [Math.min(low, high), Math.max(low, high)];
}
