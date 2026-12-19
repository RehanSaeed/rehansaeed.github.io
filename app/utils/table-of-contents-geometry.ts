/** A table-of-contents link and its measured circuit position. */
export interface ICircuitRow {
  /** The link represented by this row. */
  link: HTMLElement;
  /** The heading fragment identifier without its leading hash. */
  id: string;
  /** The row's top edge relative to the table of contents. */
  top: number;
  /** The row's bottom edge relative to the table of contents. */
  bottom: number;
  /** The circuit's horizontal position relative to the table of contents. */
  x: number;
}

interface ICircuitPoint {
  x: number;
  y: number;
}

interface ICircuitSegment {
  start: ICircuitPoint;
  end: ICircuitPoint;
  control?: ICircuitPoint;
}

/** Measures table-of-contents links and aligns circuit positions by depth. */
export const measureRows = (
  links: HTMLElement[],
  rootRect: DOMRect,
  halfStroke: number,
  rtl: boolean,
): ICircuitRow[] => {
  const firstBounds = links[0]!.getBoundingClientRect();
  const firstStart = rtl
    ? rootRect.right - firstBounds.right
    : firstBounds.left - rootRect.left;
  return links.map((link) => {
    const bounds = link.getBoundingClientRect();
    const start = rtl
      ? rootRect.right - bounds.right
      : bounds.left - rootRect.left;
    return {
      link,
      id: link.getAttribute("href")?.slice(1) ?? "",
      top: bounds.top - rootRect.top,
      bottom: bounds.bottom - rootRect.top,
      x: halfStroke + start - firstStart,
    };
  });
};

/** Creates circuit points that follow the indentation of the measured links. */
export const circuitPoints = (
  rows: ICircuitRow[],
  bend: number,
): ICircuitPoint[] => {
  const points = [{ x: rows[0]!.x, y: rows[0]!.top }];
  for (const [index, row] of rows.entries()) {
    if (index && rows[index - 1]!.x !== row.x) {
      points.push({
        x: row.x,
        y: row.top + Math.min(bend, (row.bottom - row.top) / 2),
      });
    }
    const next = rows[index + 1];
    points.push({
      x: row.x,
      y:
        row.bottom -
        (next && next.x !== row.x
          ? Math.min(bend, (row.bottom - row.top) / 2)
          : 0),
    });
  }
  return points;
};

/** Builds the circuit SVG path and its segments for link-highlight geometry. */
export const createCircuit = (points: ICircuitPoint[], radius: number) => {
  let path = `M ${points[0]!.x} ${points[0]!.y}`;
  let cursor = points[0]!;
  const segments: ICircuitSegment[] = [];
  const lineTo = (end: ICircuitPoint) => {
    path += ` L ${end.x} ${end.y}`;
    segments.push({ start: cursor, end });
    cursor = end;
  };
  const curveTo = (control: ICircuitPoint, end: ICircuitPoint) => {
    path += ` Q ${control.x} ${control.y} ${end.x} ${end.y}`;
    segments.push({ start: cursor, control, end });
    cursor = end;
  };
  for (let index = 1; index < points.length - 1; index++) {
    const previous = points[index - 1]!;
    const point = points[index]!;
    const next = points[index + 1]!;
    const before = Math.hypot(point.x - previous.x, point.y - previous.y);
    const after = Math.hypot(next.x - point.x, next.y - point.y);
    const distance = Math.min(radius, before / 2, after / 2);
    if (!distance) {
      lineTo(point);
      continue;
    }
    lineTo({
      x: point.x + ((previous.x - point.x) * distance) / before,
      y: point.y + ((previous.y - point.y) * distance) / before,
    });
    curveTo(point, {
      x: point.x + ((next.x - point.x) * distance) / after,
      y: point.y + ((next.y - point.y) * distance) / after,
    });
  }
  lineTo(points.at(-1)!);
  return { path, segments };
};

const circuitXAt = (segments: ICircuitSegment[], y: number): number => {
  const segment = segments.find((item) => item.end.y >= y) ?? segments.at(-1)!;
  const { start, end, control } = segment;
  if (!control) {
    const progress = end.y === start.y ? 0 : (y - start.y) / (end.y - start.y);
    return start.x + (end.x - start.x) * progress;
  }
  let low = 0;
  let high = 1;
  for (let index = 0; index < 16; index++) {
    const middle = (low + high) / 2;
    const inverse = 1 - middle;
    const pointY =
      inverse * inverse * start.y +
      2 * inverse * middle * control.y +
      middle * middle * end.y;
    if (pointY < y) {
      low = middle;
    } else {
      high = middle;
    }
  }
  const progress = (low + high) / 2;
  const inverse = 1 - progress;
  return (
    inverse * inverse * start.x +
    2 * inverse * progress * control.x +
    progress * progress * end.x
  );
};

/** Builds the decorative SVG backgrounds that follow each link's circuit. */
export const createBackgrounds = (
  rows: ICircuitRow[],
  segments: ICircuitSegment[],
  rootRect: DOMRect,
  halfStroke: number,
  radius: number,
  rtl: boolean,
) =>
  Object.fromEntries(
    rows.map((row) => {
      const bounds = row.link.getBoundingClientRect();
      const extension = row.x - halfStroke;
      const corner = Math.min(radius, (row.bottom - row.top) / 2);
      const xAt = (y: number) => circuitXAt(segments, y);
      const topX = xAt(row.top);
      const bottomX = xAt(row.bottom);
      let path = `M ${topX + corner} ${row.top} L ${rootRect.width} ${row.top} L ${rootRect.width} ${row.bottom} L ${bottomX + corner} ${row.bottom}`;
      path += ` Q ${bottomX} ${row.bottom} ${xAt(row.bottom - corner)} ${row.bottom - corner}`;
      for (let y = row.bottom - corner - 2; y > row.top + corner; y -= 2) {
        path += ` L ${xAt(y)} ${y}`;
      }
      path += ` L ${xAt(row.top + corner)} ${row.top + corner} Q ${topX} ${row.top} ${topX + corner} ${row.top} Z`;
      return [
        row.id,
        {
          bounds: `${bounds.left - rootRect.left - (rtl ? 0 : extension)} ${row.top} ${bounds.width + extension} ${bounds.height}`,
          path,
        },
      ];
    }),
  );
