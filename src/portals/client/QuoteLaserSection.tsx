import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, FileUp, Ruler, Scissors, ShoppingCart, Sparkles } from 'lucide-react';
import { ViewerLaser } from '../../components/ViewerLaser';
import { useApp } from '../../context/AppContext';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { createSampleLaserFile, parseLaserFile } from '../../lib/parsersLaser';
import { calculateLaserQuote } from '../../lib/pricing';
import { formatDurationMinutes, formatEGP } from '../../lib/format';
import type { ParsedLaserFile } from '../../types';

export const QuoteLaserSection: React.FC = () => {
  const { lang, notify } = useApp();
  const { materialsLaser, pricingSettings } = useData();
  const { addItem } = useCart();

  const activeMaterials = useMemo(() => materialsLaser.filter((m) => m.isActive), [materialsLaser]);
  const [selectedMatId, setSelectedMatId] = useState(activeMaterials[0]?.id || '');
  const selectedMat =
    activeMaterials.find((m) => m.id === selectedMatId) || activeMaterials[0];

  const [operation, setOperation] = useState<'cut' | 'engrave' | 'both'>('cut');
  const [engraveAreaPercent, setEngraveAreaPercent] = useState(25);
  const [includeSheet, setIncludeSheet] = useState(true);
  const [quantity, setQuantity] = useState(1);
  const [parsedFile, setParsedFile] = useState<ParsedLaserFile | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setParsedFile(createSampleLaserFile('chassis'));
  }, []);

  const handleFileChange = async (file: File) => {
    try {
      const res = await parseLaserFile(file);
      setParsedFile(res);
      notify(
        res.supportedForPreview
          ? lang === 'ar'
            ? `تم تحليل ملف ${res.fileName} بنجاح!`
            : `Analyzed ${res.fileName}!`
          : lang === 'ar'
            ? 'تم إرفاق الملف للتسعير اليدوي من فريق الليزر'
            : 'File attached for manual laser quote',
        res.supportedForPreview ? 'success' : 'info'
      );
    } catch (err) {
      console.error(err);
      notify(lang === 'ar' ? 'تعذر قراءة الملف' : 'Failed to parse file', 'error');
    }
  };

  const quote = useMemo(() => {
    if (!parsedFile || !parsedFile.supportedForPreview || !selectedMat) return null;
    return calculateLaserQuote({
      dimensionsMm: parsedFile.dimensionsMm,
      cutLengthMm: parsedFile.cutLengthMm,
      material: selectedMat,
      operation,
      engraveAreaPercent,
      includeMaterialSheet: includeSheet,
      quantity,
      settings: pricingSettings,
    });
  }, [parsedFile, selectedMat, operation, engraveAreaPercent, includeSheet, quantity, pricingSettings]);

  const handleAddToCart = () => {
    if (!parsedFile || !selectedMat) return;
    if (!parsedFile.supportedForPreview) {
      addItem({
        type: 'laser_cut',
        titleAr: `تقطيع ليزر (تسعير يدوي): ${parsedFile.fileName}`,
        titleEn: `Laser Cut (Manual Quote): ${parsedFile.fileName}`,
        quantity,
        unitPrice: 0,
        totalPrice: 0,
        manualQuote: true,
        fileName: parsedFile.fileName,
        specs: {
          material: selectedMat.nameEn,
          operation,
        },
      });
      notify(lang === 'ar' ? 'تم إضافة الملف لطلب التسعير اليدوي' : 'Added for manual quote', 'info');
      return;
    }
    if (!quote) return;

    const discountedUnit = Math.round((quote.totalPrice / quantity) * 100) / 100;
    addItem({
      type: 'laser_cut',
      titleAr: `تقطيع ليزر: ${parsedFile.fileName}`,
      titleEn: `Laser Cut: ${parsedFile.fileName}`,
      quantity,
      unitPrice: discountedUnit,
      totalPrice: quote.totalPrice,
      fileName: parsedFile.fileName,
      specs: {
        material: selectedMat.nameEn,
        operation,
        dimensions: `${parsedFile.dimensionsMm.width}×${parsedFile.dimensionsMm.height} mm`,
        cutLength: `${parsedFile.cutLengthMm} mm`,
        estTime: formatDurationMinutes(quote.totalTimeMinutes, 'en'),
        includeSheet: includeSheet ? 'Yes' : 'Customer Sheet',
      },
    });
    notify(lang === 'ar' ? 'تم إضافة طلب الليزر إلى السلة!' : 'Laser job added to cart!');
  };

  return (
    <section id="quote-laser" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-botrix-purple mb-2">
            <Scissors className="w-4 h-4" />
            {lang === 'ar' ? 'حاسبة تقطيع وحفر الليزر' : 'Instant Laser Cutting Quoter'}
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
            {lang === 'ar'
              ? 'ارفع ملف DXF أو SVG وشوف التصميم ووقت التقطيع والسعر'
              : 'Upload DXF / SVG for Live Preview, Time & Price'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
            {lang === 'ar'
              ? 'خشب MDF، أبلكاش، وأكريليك بسماكات مختلفة — معاينة حية لملفات DXF و SVG، أو تسعير يدوي لـ AI / CDR / PDF.'
              : 'MDF, Plywood & Acrylic in multiple thicknesses — live DXF/SVG preview, plus manual intake for AI/CDR/PDF.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setParsedFile(createSampleLaserFile('chassis'))}
            className="px-3.5 py-2 rounded-xl text-xs font-bold border border-botrix-purple/40 text-botrix-purple hover:bg-botrix-purple/10 transition inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {lang === 'ar' ? 'عينة: شاسيه UGV' : 'Sample: UGV Chassis'}
          </button>
          <button
            type="button"
            onClick={() => setParsedFile(createSampleLaserFile('panel'))}
            className="px-3.5 py-2 rounded-xl text-xs font-bold border border-botrix-cyan/40 text-botrix-blue dark:text-botrix-cyan hover:bg-botrix-cyan/10 transition inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {lang === 'ar' ? 'عينة: لوحة أكريليك' : 'Sample: Control Panel'}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Upload + Vector Preview + Stats */}
        <div className="lg:col-span-7 space-y-4">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFileChange(f);
            }}
            onClick={() => inputRef.current?.click()}
            className="cursor-pointer glass-card rounded-2xl p-5 border-2 border-dashed border-botrix-purple/40 hover:border-botrix-purple hover:bg-botrix-purple/5 transition flex flex-wrap items-center justify-between gap-4"
          >
            <input
              ref={inputRef}
              type="file"
              accept=".dxf,.svg,.ai,.cdr,.pdf,.eps,.png,.jpg"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileChange(f);
              }}
            />
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-fuchsia-600 flex items-center justify-center text-white shadow-lg shrink-0">
                <FileUp className="w-6 h-6" />
              </div>
              <div>
                <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                  {parsedFile
                    ? parsedFile.fileName
                    : lang === 'ar'
                      ? 'اسحب ملف الليزر هنا أو اضغط للرفع'
                      : 'Drop your DXF/SVG file here or click to upload'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  DXF, SVG {lang === 'ar' ? '(معاينة وحساب فوري)' : '(instant preview)'} · AI, CDR, PDF{' '}
                  {lang === 'ar' ? '(تسعير يدوي)' : '(manual)'}
                </div>
              </div>
            </div>
            <span className="px-4 py-2 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-300 text-xs font-extrabold">
              {lang === 'ar' ? 'رفع ملف' : 'Upload File'}
            </span>
          </div>

          <ViewerLaser
            file={parsedFile}
            operation={operation}
            materialCategory={selectedMat?.category || 'wood'}
            fitsBed={quote?.fitsBed ?? true}
            bedSizeMm={{ x: pricingSettings.laserMaxXMm, y: pricingSettings.laserMaxYMm }}
          />

          {parsedFile && parsedFile.supportedForPreview && (
            <div className="grid grid-cols-3 gap-3">
              <div className="glass-card rounded-2xl p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 mb-1">
                  <Ruler className="w-3.5 h-3.5 text-botrix-cyan" />
                  {lang === 'ar' ? 'المقاس (مم)' : 'Size (mm)'}
                </div>
                <div className="text-sm font-black" dir="ltr">
                  {parsedFile.dimensionsMm.width} × {parsedFile.dimensionsMm.height}
                </div>
              </div>
              <div className="glass-card rounded-2xl p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 mb-1">
                  <Scissors className="w-3.5 h-3.5 text-botrix-purple" />
                  {lang === 'ar' ? 'طول مسار القص' : 'Cut Path'}
                </div>
                <div className="text-sm font-black" dir="ltr">
                  {parsedFile.cutLengthMm} mm
                </div>
              </div>
              <div className="glass-card rounded-2xl p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 mb-1">
                  <Clock className="w-3.5 h-3.5 text-emerald-500" />
                  {lang === 'ar' ? 'الوقت التقديري' : 'Est. Time'}
                </div>
                <div className="text-sm font-black text-botrix-gradient">
                  {quote ? formatDurationMinutes(quote.totalTimeMinutes, lang) : '—'}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Laser Options & Price */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-5 shadow-xl">
          <div>
            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-2 block">
              {lang === 'ar' ? 'الخامة والسماكة' : 'Material & Thickness'}
            </span>
            <select
              value={selectedMat?.id || ''}
              onChange={(e) => setSelectedMatId(e.target.value)}
              className="w-full px-3.5 py-3 rounded-xl bg-slate-50 dark:bg-botrix-card border border-slate-200 dark:border-white/10 text-sm font-bold focus:outline-none focus:border-botrix-purple"
            >
              {activeMaterials.map((m) => (
                <option key={m.id} value={m.id}>
                  {lang === 'ar' ? m.nameAr : m.nameEn} — {formatEGP(m.pricePerMinute, lang)}/
                  {lang === 'ar' ? 'د' : 'min'}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-2 block">
              {lang === 'ar' ? 'نوع العملية' : 'Operation Type'}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'cut' as const, ar: 'تقطيع', en: 'Cut' },
                { id: 'engrave' as const, ar: 'حفر فقط', en: 'Engrave' },
                { id: 'both' as const, ar: 'قص + حفر', en: 'Both' },
              ].map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setOperation(op.id)}
                  className={`py-2.5 rounded-xl text-xs font-extrabold border transition ${
                    operation === op.id
                      ? 'bg-gradient-to-r from-purple-500 to-fuchsia-600 text-white border-transparent shadow'
                      : 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {lang === 'ar' ? op.ar : op.en}
                </button>
              ))}
            </div>
          </div>

          {operation !== 'cut' && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10">
              <div className="flex justify-between text-xs font-extrabold mb-2">
                <span>{lang === 'ar' ? 'نسبة مساحة الحفر' : 'Engraving Area Coverage'}</span>
                <span className="text-botrix-purple">{engraveAreaPercent}%</span>
              </div>
              <input
                type="range"
                min={5}
                max={100}
                step={5}
                value={engraveAreaPercent}
                onChange={(e) => setEngraveAreaPercent(Number(e.target.value))}
                className="w-full accent-purple-500 cursor-pointer"
              />
            </div>
          )}

          <label className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 cursor-pointer">
            <div>
              <div className="text-xs font-extrabold">
                {lang === 'ar' ? 'توفير الخامة من Botrix' : 'Include Material Sheet'}
              </div>
              <div className="text-[11px] text-slate-500">
                {lang === 'ar'
                  ? 'لو ألغيت التحديد ستحضر اللوح معك'
                  : 'Uncheck if supplying your own sheet'}
              </div>
            </div>
            <input
              type="checkbox"
              checked={includeSheet}
              onChange={(e) => setIncludeSheet(e.target.checked)}
              className="w-4 h-4 accent-purple-500"
            />
          </label>

          <div>
            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1.5 block">
              {lang === 'ar' ? 'الكمية' : 'Quantity'}
            </span>
            <input
              type="number"
              min={1}
              max={200}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm font-bold focus:outline-none focus:border-botrix-purple"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-2">
            {quote ? (
              <>
                <div className="flex justify-between text-xs text-slate-500">
                  <span>{lang === 'ar' ? 'تكلفة التقطيع/الحفر' : 'Laser time cost'}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {formatEGP(quote.cuttingCost + quote.engravingCost, lang)}
                  </span>
                </div>
                {includeSheet && (
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>{lang === 'ar' ? 'تكلفة الخامة التقديرية' : 'Material sheet'}</span>
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      {formatEGP(quote.materialCost, lang)}
                    </span>
                  </div>
                )}
                {quote.discountPercent > 0 && (
                  <div className="flex justify-between text-xs font-bold text-emerald-500">
                    <span>{lang === 'ar' ? 'خصم الكمية' : 'Bulk discount'}</span>
                    <span>-{quote.discountPercent}%</span>
                  </div>
                )}
                <div className="flex items-end justify-between pt-2">
                  <span className="text-sm font-extrabold">
                    {lang === 'ar' ? 'الإجمالي التقديري' : 'Estimated Total'}
                  </span>
                  <span className="text-3xl font-black text-botrix-gradient">
                    {formatEGP(quote.totalPrice, lang)}
                  </span>
                </div>
              </>
            ) : (
              <div className="text-center py-2 text-xs font-bold text-amber-500">
                {lang === 'ar'
                  ? 'سيتم تسعير الملف يدوياً من فريق الليزر'
                  : 'File will be manually quoted by our team'}
              </div>
            )}

            <button
              type="button"
              disabled={!parsedFile}
              onClick={handleAddToCart}
              className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-500 via-blue-600 to-cyan-500 text-white font-extrabold text-sm shadow-glow hover:opacity-95 transition flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>
                {parsedFile && !parsedFile.supportedForPreview
                  ? lang === 'ar'
                    ? 'اطلب تسعير يدوي'
                    : 'Request Manual Quote'
                  : lang === 'ar'
                    ? 'أضف تقطيع الليزر للسلة'
                    : 'Add Laser Job to Cart'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
