import React from 'react';
import { Scissors } from 'lucide-react';
import type { ParsedLaserFile } from '../types';
import { useApp } from '../context/AppContext';

interface ViewerLaserProps {
  file: ParsedLaserFile | null;
  operation: 'cut' | 'engrave' | 'both';
  materialCategory: 'wood' | 'acrylic' | 'other';
  fitsBed: boolean;
  bedSizeMm: { x: number; y: number };
}

export const ViewerLaser: React.FC<ViewerLaserProps> = ({
  file,
  operation,
  materialCategory,
  fitsBed,
  bedSizeMm,
}) => {
  const { lang } = useApp();

  const sheetFill =
    materialCategory === 'wood'
      ? 'fill-amber-700/20 stroke-amber-400/50'
      : 'fill-cyan-500/10 stroke-cyan-400/50';

  const strokeColor =
    operation === 'engrave' ? '#A855F7' : operation === 'both' ? '#00D4FF' : '#F43F5E';

  return (
    <div className="relative w-full h-[360px] sm:h-[400px] rounded-2xl overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-[#070D20] grid-pattern flex items-center justify-center p-6">
      {!file || !file.supportedForPreview ? (
        <div className="text-center p-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-purple-500/15 border border-purple-400/30 flex items-center justify-center mb-3">
            <Scissors className="w-8 h-8 text-purple-400" />
          </div>
          <p className="font-bold text-slate-700 dark:text-slate-200">
            {file
              ? lang === 'ar'
                ? `تم رفع ملف ${file.extension} — سيتم التسعير والمراجعة يدوياً`
                : `${file.extension} file attached — manual quote review ready`
              : lang === 'ar'
                ? 'ارفع ملف DXF أو SVG أو جرّب تصميم جاهز'
                : 'Upload a DXF or SVG file or try a sample plate'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            DXF · SVG (AI · CDR · PDF manual quote)
          </p>
        </div>
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <svg
            viewBox={file.viewBox}
            className="max-w-full max-h-full drop-shadow-[0_0_16px_rgba(0,212,255,0.28)]"
            preserveAspectRatio="xMidYMid meet"
          >
            {file.svgPaths.map((d, idx) => (
              <path
                key={idx}
                d={d}
                fill={idx === 0 && operation !== 'cut' ? 'rgba(168,85,247,0.12)' : 'none'}
                className={idx === 0 ? sheetFill : ''}
                stroke={idx === 0 ? strokeColor : operation === 'engrave' ? '#A855F7' : '#00D4FF'}
                strokeWidth={Math.max(0.7, file.dimensionsMm.width / 170)}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </svg>
        </div>
      )}

      {/* Legend */}
      <div className="absolute top-3 start-3 flex items-center gap-2 text-[11px] font-bold">
        <span className="px-2.5 py-1 rounded-full bg-white/85 dark:bg-slate-900/80 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
          <span
            className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: strokeColor }}
          />
          {operation === 'cut'
            ? lang === 'ar'
              ? 'مسار تقطيع'
              : 'Cut Path'
            : operation === 'engrave'
              ? lang === 'ar'
                ? 'حفر ليزر'
                : 'Engrave'
              : lang === 'ar'
                ? 'تقطيع + حفر'
                : 'Cut + Engrave'}
        </span>
      </div>

      {file && file.supportedForPreview && (
        <div
          className={`absolute bottom-3 start-3 px-3 py-1 rounded-full text-xs font-bold border backdrop-blur-md ${
            fitsBed
              ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/35'
              : 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/35'
          }`}
        >
          {fitsBed
            ? lang === 'ar'
              ? `✓ ${file.dimensionsMm.width}×${file.dimensionsMm.height} مم — مناسب لماكينة الليزر (${bedSizeMm.x}×${bedSizeMm.y})`
              : `✓ ${file.dimensionsMm.width}×${file.dimensionsMm.height} mm — fits laser bed (${bedSizeMm.x}×${bedSizeMm.y})`
            : lang === 'ar'
              ? `⚠ أكبر من مساحة الليزر`
              : `⚠ Exceeds laser bed size`}
        </div>
      )}
    </div>
  );
};
