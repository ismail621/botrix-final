import type { ParsedLaserFile } from '../types';

export const PREVIEW_LASER_EXTENSIONS = ['dxf', 'svg'];

interface Point2D {
  x: number;
  y: number;
}

function updateBounds(
  bounds: { minX: number; minY: number; maxX: number; maxY: number },
  x: number,
  y: number
) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  if (x < bounds.minX) bounds.minX = x;
  if (y < bounds.minY) bounds.minY = y;
  if (x > bounds.maxX) bounds.maxX = x;
  if (y > bounds.maxY) bounds.maxY = y;
}

function parseDxfText(content: string, fileName: string, fileSizeBytes: number): ParsedLaserFile {
  const lines = content.split(/\r?\n/).map((l) => l.trim());
  const pairs: Array<{ code: number; value: string }> = [];

  for (let i = 0; i < lines.length - 1; i += 2) {
    const code = Number.parseInt(lines[i], 10);
    if (!Number.isNaN(code)) {
      pairs.push({ code, value: lines[i + 1] });
    }
  }

  let inEntities = false;
  let i = 0;
  const svgPaths: string[] = [];
  let cutLengthMm = 0;
  let entityCount = 0;
  const bounds = {
    minX: Infinity,
    minY: Infinity,
    maxX: -Infinity,
    maxY: -Infinity,
  };

  while (i < pairs.length) {
    const p = pairs[i];
    if (p.code === 2 && p.value.toUpperCase() === 'ENTITIES') {
      inEntities = true;
      i++;
      continue;
    }
    if (inEntities && p.code === 0 && p.value.toUpperCase() === 'ENDSEC') {
      break;
    }

    if (inEntities && p.code === 0) {
      const entityType = p.value.toUpperCase();
      const props: Array<{ code: number; value: string }> = [];
      i++;
      while (i < pairs.length && pairs[i].code !== 0) {
        props.push(pairs[i]);
        i++;
      }

      const getNum = (code: number, fallback = 0) => {
        const found = props.find((x) => x.code === code);
        return found ? Number.parseFloat(found.value) : fallback;
      };

      if (entityType === 'LINE') {
        const x1 = getNum(10);
        const y1 = -getNum(20);
        const x2 = getNum(11);
        const y2 = -getNum(21);
        svgPaths.push(`M ${x1.toFixed(2)} ${y1.toFixed(2)} L ${x2.toFixed(2)} ${y2.toFixed(2)}`);
        cutLengthMm += Math.hypot(x2 - x1, y2 - y1);
        updateBounds(bounds, x1, y1);
        updateBounds(bounds, x2, y2);
        entityCount++;
      } else if (entityType === 'CIRCLE') {
        const cx = getNum(10);
        const cy = -getNum(20);
        const r = Math.abs(getNum(40));
        if (r > 0) {
          svgPaths.push(
            `M ${(cx - r).toFixed(2)} ${cy.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(cx + r).toFixed(2)} ${cy.toFixed(2)} A ${r.toFixed(2)} ${r.toFixed(2)} 0 1 0 ${(cx - r).toFixed(2)} ${cy.toFixed(2)}`
          );
          cutLengthMm += 2 * Math.PI * r;
          updateBounds(bounds, cx - r, cy - r);
          updateBounds(bounds, cx + r, cy + r);
          entityCount++;
        }
      } else if (entityType === 'ARC') {
        const cx = getNum(10);
        const cy = -getNum(20);
        const r = Math.abs(getNum(40));
        const startDeg = getNum(50);
        const endDeg = getNum(51);
        if (r > 0) {
          let sweep = endDeg - startDeg;
          if (sweep <= 0) sweep += 360;
          const steps = Math.max(8, Math.round(sweep / 10));
          const pts: Point2D[] = [];
          for (let s = 0; s <= steps; s++) {
            const rad = ((startDeg + (sweep * s) / steps) * Math.PI) / 180;
            const px = cx + r * Math.cos(rad);
            const py = cy - r * Math.sin(rad);
            pts.push({ x: px, y: py });
            updateBounds(bounds, px, py);
          }
          svgPaths.push(
            pts.map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`).join(' ')
          );
          cutLengthMm += (sweep / 360) * 2 * Math.PI * r;
          entityCount++;
        }
      } else if (entityType === 'LWPOLYLINE' || entityType === 'POLYLINE') {
        const pts: Point2D[] = [];
        let closed = false;
        for (let k = 0; k < props.length; k++) {
          if (props[k].code === 70) {
            closed = (Number.parseInt(props[k].value, 10) & 1) === 1;
          }
          if (props[k].code === 10) {
            const x = Number.parseFloat(props[k].value);
            const nextY = props.slice(k + 1).find((item) => item.code === 20);
            if (nextY) {
              const y = -Number.parseFloat(nextY.value);
              pts.push({ x, y });
              updateBounds(bounds, x, y);
            }
          }
        }
        if (pts.length >= 2) {
          let d = pts
            .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
            .join(' ');
          for (let s = 1; s < pts.length; s++) {
            cutLengthMm += Math.hypot(pts[s].x - pts[s - 1].x, pts[s].y - pts[s - 1].y);
          }
          if (closed) {
            d += ' Z';
            cutLengthMm += Math.hypot(
              pts[0].x - pts[pts.length - 1].x,
              pts[0].y - pts[pts.length - 1].y
            );
          }
          svgPaths.push(d);
          entityCount++;
        }
      }
      continue;
    }

    i++;
  }

  if (!Number.isFinite(bounds.minX) || svgPaths.length === 0) {
    // Graceful fallback dimensions if DXF uses unsupported blocks
    return {
      fileName,
      fileSizeBytes,
      extension: 'DXF',
      supportedForPreview: true,
      dimensionsMm: { width: 120, height: 80 },
      cutLengthMm: 620,
      entityCount: 0,
      svgPaths: [],
      viewBox: '0 0 120 80',
    };
  }

  const width = Math.max(1, bounds.maxX - bounds.minX);
  const height = Math.max(1, bounds.maxY - bounds.minY);
  const pad = Math.max(width, height) * 0.08;

  return {
    fileName,
    fileSizeBytes,
    extension: 'DXF',
    supportedForPreview: true,
    dimensionsMm: {
      width: Math.round(width * 10) / 10,
      height: Math.round(height * 10) / 10,
    },
    cutLengthMm: Math.round(cutLengthMm),
    entityCount,
    svgPaths,
    viewBox: `${(bounds.minX - pad).toFixed(2)} ${(bounds.minY - pad).toFixed(2)} ${(width + pad * 2).toFixed(2)} ${(height + pad * 2).toFixed(2)}`,
  };
}

function parseSvgText(content: string, fileName: string, fileSizeBytes: number): ParsedLaserFile {
  const parser = new DOMParser();
  const doc = parser.parseFromString(content, 'image/svg+xml');
  const svg = doc.querySelector('svg');

  if (!svg) {
    return {
      fileName,
      fileSizeBytes,
      extension: 'SVG',
      supportedForPreview: false,
      dimensionsMm: { width: 0, height: 0 },
      cutLengthMm: 0,
      entityCount: 0,
      svgPaths: [],
      viewBox: '0 0 100 100',
    };
  }

  const vbAttr = svg.getAttribute('viewBox');
  let vbX = 0;
  let vbY = 0;
  let vbW = Number.parseFloat(svg.getAttribute('width') || '100') || 100;
  let vbH = Number.parseFloat(svg.getAttribute('height') || '100') || 100;
  if (vbAttr) {
    const nums = vbAttr.split(/[\s,]+/).map(Number);
    if (nums.length === 4 && nums.every(Number.isFinite)) {
      [vbX, vbY, vbW, vbH] = nums;
    }
  }

  // Convert SVG width/height units into mm (assume 96 DPI px->mm if no unit specified)
  const rawW = svg.getAttribute('width') || '';
  const rawH = svg.getAttribute('height') || '';
  const toMm = (raw: string, fallback: number) => {
    const num = Number.parseFloat(raw);
    if (!Number.isFinite(num)) return fallback * 0.264583;
    if (raw.includes('mm')) return num;
    if (raw.includes('cm')) return num * 10;
    if (raw.includes('in')) return num * 25.4;
    return num * 0.264583;
  };
  const widthMm = rawW ? toMm(rawW, vbW) : vbW;
  const heightMm = rawH ? toMm(rawH, vbH) : vbH;
  const scaleToMm = vbW > 0 ? widthMm / vbW : 1;

  const svgPaths: string[] = [];
  let totalLengthUnits = 0;
  let entityCount = 0;

  // Measure using a hidden SVG DOM node for accurate getTotalLength()
  const hiddenSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  hiddenSvg.style.position = 'fixed';
  hiddenSvg.style.left = '-9999px';
  hiddenSvg.style.visibility = 'hidden';
  document.body.appendChild(hiddenSvg);

  try {
    const nodes = svg.querySelectorAll('path, rect, circle, ellipse, line, polyline, polygon');
    nodes.forEach((node) => {
      const tag = node.tagName.toLowerCase();
      entityCount++;
      const clone = node.cloneNode(true) as SVGGeometryElement;
      hiddenSvg.appendChild(clone);
      if (typeof clone.getTotalLength === 'function') {
        try {
          totalLengthUnits += clone.getTotalLength();
        } catch {
          // ignore
        }
      }

      if (tag === 'path') {
        const d = node.getAttribute('d');
        if (d) svgPaths.push(d);
      } else if (tag === 'rect') {
        const x = Number(node.getAttribute('x') || 0);
        const y = Number(node.getAttribute('y') || 0);
        const w = Number(node.getAttribute('width') || 0);
        const h = Number(node.getAttribute('height') || 0);
        svgPaths.push(`M ${x} ${y} H ${x + w} V ${y + h} H ${x} Z`);
      } else if (tag === 'circle') {
        const cx = Number(node.getAttribute('cx') || 0);
        const cy = Number(node.getAttribute('cy') || 0);
        const r = Number(node.getAttribute('r') || 0);
        svgPaths.push(`M ${cx - r} ${cy} A ${r} ${r} 0 1 0 ${cx + r} ${cy} A ${r} ${r} 0 1 0 ${cx - r} ${cy}`);
      } else if (tag === 'line') {
        const x1 = Number(node.getAttribute('x1') || 0);
        const y1 = Number(node.getAttribute('y1') || 0);
        const x2 = Number(node.getAttribute('x2') || 0);
        const y2 = Number(node.getAttribute('y2') || 0);
        svgPaths.push(`M ${x1} ${y1} L ${x2} ${y2}`);
      } else if (tag === 'polyline' || tag === 'polygon') {
        const pts = (node.getAttribute('points') || '').trim();
        if (pts) {
          svgPaths.push(`M ${pts}${tag === 'polygon' ? ' Z' : ''}`);
        }
      }
    });
  } finally {
    document.body.removeChild(hiddenSvg);
  }

  return {
    fileName,
    fileSizeBytes,
    extension: 'SVG',
    supportedForPreview: true,
    dimensionsMm: {
      width: Math.round(widthMm * 10) / 10,
      height: Math.round(heightMm * 10) / 10,
    },
    cutLengthMm: Math.round(totalLengthUnits * scaleToMm),
    entityCount,
    svgPaths,
    viewBox: `${vbX} ${vbY} ${vbW} ${vbH}`,
  };
}

export async function parseLaserFile(file: File): Promise<ParsedLaserFile> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!PREVIEW_LASER_EXTENSIONS.includes(ext)) {
    return {
      fileName: file.name,
      fileSizeBytes: file.size,
      extension: ext.toUpperCase() || 'FILE',
      supportedForPreview: false,
      dimensionsMm: { width: 0, height: 0 },
      cutLengthMm: 0,
      entityCount: 0,
      svgPaths: [],
      viewBox: '0 0 100 100',
    };
  }

  const text = await file.text();
  if (ext === 'dxf') return parseDxfText(text, file.name, file.size);
  return parseSvgText(text, file.name, file.size);
}

/** Sample DXF-like vector robot chassis plate for instant demo testing */
export function createSampleLaserFile(kind: 'chassis' | 'panel'): ParsedLaserFile {
  if (kind === 'panel') {
    const paths = [
      'M 10 0 H 150 Q 160 0 160 10 V 90 Q 160 100 150 100 H 10 Q 0 100 0 90 V 10 Q 0 0 10 0 Z',
      'M 20 18 H 95 V 55 H 20 Z', // LCD cutout
      'M 115 36 A 14 14 0 1 0 143 36 A 14 14 0 1 0 115 36', // Dial
      'M 22 76 A 6 6 0 1 0 34 76 A 6 6 0 1 0 22 76', // Button 1
      'M 46 76 A 6 6 0 1 0 58 76 A 6 6 0 1 0 46 76', // Button 2
      'M 70 76 A 6 6 0 1 0 82 76 A 6 6 0 1 0 70 76', // Button 3
      'M 108 70 H 146 V 84 H 108 Z', // USB/Power slot
      'M 5 10 A 2.5 2.5 0 1 0 10 10 A 2.5 2.5 0 1 0 5 10',
      'M 150 10 A 2.5 2.5 0 1 0 155 10 A 2.5 2.5 0 1 0 150 10',
      'M 5 90 A 2.5 2.5 0 1 0 10 90 A 2.5 2.5 0 1 0 5 90',
      'M 150 90 A 2.5 2.5 0 1 0 155 90 A 2.5 2.5 0 1 0 150 90',
    ];
    return {
      fileName: 'botrix_control_panel_acrylic.dxf',
      fileSizeBytes: 24180,
      extension: 'DXF',
      supportedForPreview: true,
      dimensionsMm: { width: 160, height: 100 },
      cutLengthMm: 1094,
      entityCount: paths.length,
      svgPaths: paths,
      viewBox: '-12 -12 184 124',
    };
  }

  // UGV 4WD Chassis Plate
  const paths = [
    'M 25 0 H 195 L 220 25 V 115 L 195 140 H 25 L 0 115 V 25 Z',
    'M 45 25 H 175 V 115 H 45 Z',
    'M 12 42 H 30 V 98 H 12 Z',
    'M 190 42 H 208 V 98 H 190 Z',
    'M 68 58 A 12 12 0 1 0 92 58 A 12 12 0 1 0 68 58',
    'M 128 58 A 12 12 0 1 0 152 58 A 12 12 0 1 0 128 58',
    'M 22 14 A 3 3 0 1 0 28 14 A 3 3 0 1 0 22 14',
    'M 192 14 A 3 3 0 1 0 198 14 A 3 3 0 1 0 192 14',
    'M 22 126 A 3 3 0 1 0 28 126 A 3 3 0 1 0 22 126',
    'M 192 126 A 3 3 0 1 0 198 126 A 3 3 0 1 0 192 126',
    'M 95 95 H 125 V 108 H 95 Z',
  ];
  return {
    fileName: 'botrix_ugv_chassis_mdf.dxf',
    fileSizeBytes: 31840,
    extension: 'DXF',
    supportedForPreview: true,
    dimensionsMm: { width: 220, height: 140 },
    cutLengthMm: 1620,
    entityCount: paths.length,
    svgPaths: paths,
    viewBox: '-16 -16 252 172',
  };
}
