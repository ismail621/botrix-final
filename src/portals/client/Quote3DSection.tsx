import React, { useEffect, useMemo, useRef, useState } from 'react';
import type * as THREE from 'three';
import {
  AlertTriangle,
  Box,
  Clock,
  FileUp,
  Layers,
  Scale,
  ShoppingCart,
  Sparkles,
  Ruler,
} from 'lucide-react';
import { Viewer3D } from '../../components/Viewer3D';
import { useApp } from '../../context/AppContext';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { createSample3DModel, parse3DFile } from '../../lib/parsers3d';
import { calculate3DQuote } from '../../lib/pricing';
import { formatDurationMinutes, formatEGP } from '../../lib/format';
import type { Parsed3DModel } from '../../types';

export const Quote3DSection: React.FC = () => {
  const { lang, notify } = useApp();
  const { materials3D, pricingSettings } = useData();
  const { addItem } = useCart();

  const activeMaterials = useMemo(() => materials3D.filter((m) => m.isActive), [materials3D]);
  const [selectedMatId, setSelectedMatId] = useState(activeMaterials[0]?.id || '');
  const selectedMat =
    activeMaterials.find((m) => m.id === selectedMatId) || activeMaterials[0];

  const [infill, setInfill] = useState(20);
  const [layerHeight, setLayerHeight] = useState<0.12 | 0.2 | 0.28>(0.2);
  const [supports, setSupports] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [selectedColor, setSelectedColor] = useState('#00D4FF');
  const [unitScale, setUnitScale] = useState<1 | 10 | 25.4>(1);
  const [loading, setLoading] = useState(false);
  const [currentFile, setCurrentFile] = useState<File | null>(null);
  const [parsedModel, setParsedModel] = useState<Parsed3DModel | null>(null);
  const [threeObj, setThreeObj] = useState<THREE.Object3D | null>(null);
  const [manualNotes, setManualNotes] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Load initial cool sample on mount so visitor immediately sees live 3D viewer in action!
  useEffect(() => {
    const sample = createSample3DModel('bracket');
    setParsedModel(sample.model);
    setThreeObj(sample.object);
  }, []);

  useEffect(() => {
    if (selectedMat && !selectedMat.colors.includes(selectedColor)) {
      setSelectedColor(selectedMat.colors[0] || '#00D4FF');
    }
  }, [selectedMat, selectedColor]);

  const handleFileChange = async (file: File, scale = unitScale) => {
    setLoading(true);
    setCurrentFile(file);
    try {
      const res = await parse3DFile(file, scale);
      setParsedModel(res.model);
      setThreeObj(res.object);
      if (res.model.supportedForPreview) {
        notify(
          lang === 'ar'
            ? `تم تحليل ملف ${res.model.fileName} بنجاح!`
            : `Analyzed ${res.model.fileName} successfully!`
        );
      } else {
        notify(
          lang === 'ar'
            ? 'تم إرفاق ملف CAD — أضفه للسلة لطلب تسعير هندسي يدوي'
            : 'CAD file attached — add to cart for manual engineering quote',
          'info'
        );
      }
    } catch (err) {
      console.error(err);
      notify(
        lang === 'ar'
          ? 'تعذر قراءة الملف تلقائياً — جرب صيغة STL أو OBJ'
          : 'Could not parse file automatically — try STL or OBJ',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleScaleChange = (scale: 1 | 10 | 25.4) => {
    setUnitScale(scale);
    if (currentFile) {
      handleFileChange(currentFile, scale);
    }
  };

  const loadSample = (kind: 'bracket' | 'gear') => {
    setCurrentFile(null);
    const sample = createSample3DModel(kind);
    setParsedModel(sample.model);
    setThreeObj(sample.object);
  };

  const quote = useMemo(() => {
    if (!parsedModel || !parsedModel.supportedForPreview || !selectedMat) return null;
    return calculate3DQuote({
      volumeCm3: parsedModel.volumeCm3,
      dimensionsMm: parsedModel.dimensionsMm,
      material: selectedMat,
      infillPercent: infill,
      layerHeight,
      supports,
      quantity,
      settings: pricingSettings,
    });
  }, [parsedModel, selectedMat, infill, layerHeight, supports, quantity, pricingSettings]);

  const handleAddToCart = () => {
    if (!parsedModel || !selectedMat) return;
    if (!parsedModel.supportedForPreview) {
      addItem({
        type: '3d_print',
        titleAr: `طباعة 3D (تسعير يدوي): ${parsedModel.fileName}`,
        titleEn: `3D Print (Manual Quote): ${parsedModel.fileName}`,
        quantity,
        unitPrice: 0,
        totalPrice: 0,
        manualQuote: true,
        fileName: parsedModel.fileName,
        specs: {
          material: selectedMat.name,
          infill: `${infill}%`,
          layerHeight: `${layerHeight}mm`,
          notes: manualNotes,
        },
      });
      notify(
        lang === 'ar'
          ? 'تم إضافة ملف الـ CAD لطلب التسعير اليدوي'
          : 'CAD file added for manual quote',
        'info'
      );
      return;
    }
    if (!quote) return;

    const discountedUnit = Math.round((quote.totalPrice / quantity) * 100) / 100;
    addItem({
      type: '3d_print',
      titleAr: `طباعة 3D: ${parsedModel.fileName}`,
      titleEn: `3D Print: ${parsedModel.fileName}`,
      quantity,
      unitPrice: discountedUnit,
      totalPrice: quote.totalPrice,
      fileName: parsedModel.fileName,
      specs: {
        material: selectedMat.name,
        infill: `${infill}%`,
        layerHeight: `${layerHeight}mm`,
        supports: supports ? 'Yes' : 'No',
        color: selectedColor,
        weightGrams: quote.weightGramsPerUnit,
        dimensions: `${parsedModel.dimensionsMm.x}×${parsedModel.dimensionsMm.y}×${parsedModel.dimensionsMm.z} mm`,
        estTime: formatDurationMinutes(quote.printTimeMinutesPerUnit, 'en'),
      },
    });
    notify(
      lang === 'ar'
        ? 'تم إضافة طلب الطباعة 3D إلى السلة بنجاح!'
        : '3D print order added to cart!'
    );
  };

  return (
    <section id="quote-3d" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
      <div className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-botrix-cyan mb-2">
            <Box className="w-4 h-4" />
            {lang === 'ar' ? 'حاسبة الطباعة ثلاثية الأبعاد' : 'Instant 3D Print Quoter'}
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
            {lang === 'ar'
              ? 'ارفع ملف الـ 3D واعرف المقاسات والوزن والسعر فوراً'
              : 'Upload Your 3D File for Live Preview & Instant Price'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
            {lang === 'ar'
              ? 'معاينة فورية وحساب دقيق لملفات STL / OBJ / 3MF / GLB / GLTF — وقبول ملفات STEP / SLDPRT للتسعير اليدوي.'
              : 'Real-time WebGL preview for STL / OBJ / 3MF / GLB / GLTF — plus manual quote intake for STEP / SLDPRT.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => loadSample('bracket')}
            className="px-3.5 py-2 rounded-xl text-xs font-bold border border-botrix-cyan/40 text-botrix-blue dark:text-botrix-cyan hover:bg-botrix-cyan/10 transition inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {lang === 'ar' ? 'عينة: حامل موتور' : 'Sample: Motor Mount'}
          </button>
          <button
            type="button"
            onClick={() => loadSample('gear')}
            className="px-3.5 py-2 rounded-xl text-xs font-bold border border-botrix-purple/40 text-botrix-purple hover:bg-botrix-purple/10 transition inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            {lang === 'ar' ? 'عينة: ترس UGV' : 'Sample: UGV Gear'}
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Left: Upload + Live 3D Viewer + Metrics */}
        <div className="lg:col-span-7 space-y-4">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFileChange(f);
            }}
            onClick={() => inputRef.current?.click()}
            className="cursor-pointer glass-card rounded-2xl p-5 border-2 border-dashed border-botrix-cyan/40 hover:border-botrix-cyan hover:bg-botrix-cyan/5 transition flex flex-wrap items-center justify-between gap-4"
          >
            <input
              ref={inputRef}
              type="file"
              accept=".stl,.obj,.3mf,.gltf,.glb,.step,.stp,.iges,.igs,.sldprt,.f3d"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileChange(f);
              }}
            />
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-botrix-gradient flex items-center justify-center text-white shadow-glow-sm shrink-0">
                <FileUp className="w-6 h-6" />
              </div>
              <div>
                <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                  {loading
                    ? lang === 'ar'
                      ? 'جاري تحليل الملف ثلاثي الأبعاد...'
                      : 'Analyzing 3D geometry...'
                    : parsedModel
                      ? parsedModel.fileName
                      : lang === 'ar'
                        ? 'اسحب ملفك هنا أو اضغط للرفع'
                        : 'Drop your 3D file here or click to upload'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  STL, OBJ, 3MF, GLB, GLTF {lang === 'ar' ? '(معاينة فورية)' : '(instant)'} · STEP, SLDPRT{' '}
                  {lang === 'ar' ? '(تسعير يدوي)' : '(manual)'}
                </div>
              </div>
            </div>

            <span className="px-4 py-2 rounded-xl bg-botrix-cyan/15 text-botrix-blue dark:text-botrix-cyan text-xs font-extrabold">
              {lang === 'ar' ? 'اختيار ملف' : 'Browse File'}
            </span>
          </div>

          <Viewer3D
            object={threeObj}
            color={selectedColor}
            bedSizeMm={{
              x: pricingSettings.printerMaxXMm,
              y: pricingSettings.printerMaxYMm,
              z: pricingSettings.printerMaxZMm,
            }}
            fitsPrinter={quote?.fitsPrinter ?? true}
          />

          {/* Live Geometry Telemetry Cards */}
          {parsedModel && parsedModel.supportedForPreview && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="glass-card rounded-2xl p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  <Ruler className="w-3.5 h-3.5 text-botrix-cyan" />
                  {lang === 'ar' ? 'المقاسات (مم)' : 'Dimensions (mm)'}
                </div>
                <div className="text-sm font-black text-slate-900 dark:text-white" dir="ltr">
                  {parsedModel.dimensionsMm.x} × {parsedModel.dimensionsMm.y} ×{' '}
                  {parsedModel.dimensionsMm.z}
                </div>
              </div>

              <div className="glass-card rounded-2xl p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  <Scale className="w-3.5 h-3.5 text-botrix-purple" />
                  {lang === 'ar' ? 'الوزن التقديري' : 'Est. Weight'}
                </div>
                <div className="text-base font-black text-botrix-gradient">
                  {quote ? `${quote.weightGramsPerUnit} g` : '—'}
                </div>
              </div>

              <div className="glass-card rounded-2xl p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  <Clock className="w-3.5 h-3.5 text-botrix-blue" />
                  {lang === 'ar' ? 'وقت الطباعة' : 'Est. Time'}
                </div>
                <div className="text-base font-black text-slate-900 dark:text-white">
                  {quote ? formatDurationMinutes(quote.printTimeMinutesPerUnit, lang) : '—'}
                </div>
              </div>

              <div className="glass-card rounded-2xl p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  <Layers className="w-3.5 h-3.5 text-emerald-500" />
                  {lang === 'ar' ? 'الحجم الفعلي' : 'Volume'}
                </div>
                <div className="text-base font-black text-slate-900 dark:text-white" dir="ltr">
                  {parsedModel.volumeCm3} cm³
                </div>
              </div>
            </div>
          )}

          {parsedModel && parsedModel.warnings.length > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{parsedModel.warnings[0]}</span>
            </div>
          )}
        </div>

        {/* Right: Pricing Controls */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-6 space-y-5 shadow-xl">
          {/* Unit scale (if user uploaded file exported in cm/inches) */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-600 dark:text-slate-300">
              {lang === 'ar' ? 'وحدة الملف:' : 'File Units:'}
            </span>
            <div className="flex gap-1 bg-slate-100 dark:bg-white/5 p-1 rounded-lg">
              {[
                { label: 'mm', val: 1 as const },
                { label: 'cm', val: 10 as const },
                { label: 'in', val: 25.4 as const },
              ].map((u) => (
                <button
                  key={u.label}
                  type="button"
                  onClick={() => handleScaleChange(u.val)}
                  className={`px-2.5 py-1 rounded font-bold transition ${
                    unitScale === u.val
                      ? 'bg-botrix-gradient text-white'
                      : 'text-slate-500 dark:text-slate-300'
                  }`}
                >
                  {u.label}
                </button>
              ))}
            </div>
          </div>

          {/* Material */}
          <div>
            <label className="text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-2 block">
              {lang === 'ar' ? 'اختر الخامة' : 'Select Material'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {activeMaterials.map((mat) => (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => setSelectedMatId(mat.id)}
                  className={`p-3 rounded-xl border text-start transition ${
                    selectedMat?.id === mat.id
                      ? 'border-botrix-cyan bg-botrix-cyan/10 shadow-glow-sm'
                      : 'border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 hover:border-botrix-cyan/40'
                  }`}
                >
                  <div className="font-extrabold text-sm text-slate-900 dark:text-white">
                    {mat.name}
                  </div>
                  <div className="text-[11px] font-bold text-botrix-blue dark:text-botrix-cyan mt-0.5">
                    {formatEGP(mat.pricePerGram, lang)} / {lang === 'ar' ? 'جم' : 'g'}
                  </div>
                </button>
              ))}
            </div>
            {selectedMat && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5">
                {lang === 'ar' ? selectedMat.descriptionAr : selectedMat.descriptionEn}
              </p>
            )}
          </div>

          {/* Color Swatches */}
          {selectedMat && (
            <div>
              <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-2 block">
                {lang === 'ar' ? 'لون الطباعة (معاينة حية)' : 'Filament Color (Live Preview)'}
              </span>
              <div className="flex flex-wrap gap-2">
                {selectedMat.colors.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setSelectedColor(hex)}
                    className={`w-8 h-8 rounded-full border-2 transition ${
                      selectedColor === hex
                        ? 'border-botrix-cyan scale-110 ring-2 ring-botrix-cyan/40'
                        : 'border-slate-300 dark:border-white/20'
                    }`}
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>
            </div>
          )}

          {/* INFILL SLIDER (Requested explicitly by user!) */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200">
                {lang === 'ar' ? 'نسبة الحشو الداخلي (Infill)' : 'Infill Density'}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-botrix-gradient text-white text-xs font-black">
                {infill}%
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={infill}
              onChange={(e) => setInfill(Number(e.target.value))}
              className="w-full accent-cyan-400 cursor-pointer h-2 rounded-lg"
            />
            <div className="flex justify-between text-[10px] font-bold text-slate-500 mt-1.5">
              <span>{lang === 'ar' ? '10% خفيف' : '10% Draft'}</span>
              <span>{lang === 'ar' ? '40% قياسي قوي' : '40% Strong'}</span>
              <span>{lang === 'ar' ? '100% مصمت' : '100% Solid'}</span>
            </div>
          </div>

          {/* Layer Height + Supports */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1.5 block">
                {lang === 'ar' ? 'دقة الطبقة' : 'Layer Height'}
              </span>
              <select
                value={layerHeight}
                onChange={(e) => setLayerHeight(Number(e.target.value) as 0.12 | 0.2 | 0.28)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-botrix-card border border-slate-200 dark:border-white/10 text-xs font-bold focus:outline-none focus:border-botrix-cyan"
              >
                <option value={0.12}>{lang === 'ar' ? '0.12 مم (عالية جداً)' : '0.12 mm (Ultra Fine)'}</option>
                <option value={0.2}>{lang === 'ar' ? '0.20 مم (قياسي)' : '0.20 mm (Standard)'}</option>
                <option value={0.28}>{lang === 'ar' ? '0.28 مم (سريع)' : '0.28 mm (Fast Draft)'}</option>
              </select>
            </div>
            <div>
              <span className="text-xs font-extrabold text-slate-700 dark:text-slate-200 mb-1.5 block">
                {lang === 'ar' ? 'الكمية (خصم للكميات)' : 'Quantity (Bulk %)'}
              </span>
              <input
                type="number"
                min={1}
                max={200}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs font-bold focus:outline-none focus:border-botrix-cyan"
              />
            </div>
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 cursor-pointer">
            <div>
              <div className="text-xs font-extrabold">
                {lang === 'ar' ? 'إضافة دعامات (Supports)' : 'Enable Supports'}
              </div>
              <div className="text-[11px] text-slate-500">
                {lang === 'ar'
                  ? `للبروزات المعلقة (+${pricingSettings.supportFeePercent}%)`
                  : `For overhanging parts (+${pricingSettings.supportFeePercent}%)`}
              </div>
            </div>
            <input
              type="checkbox"
              checked={supports}
              onChange={(e) => setSupports(e.target.checked)}
              className="w-4 h-4 accent-cyan-500"
            />
          </label>

          {parsedModel && !parsedModel.supportedForPreview && (
            <textarea
              rows={2}
              value={manualNotes}
              onChange={(e) => setManualNotes(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'ملاحظات للمهندس حول المقاسات أو اللون...'
                  : 'Notes for our engineer regarding scale or finish...'
              }
              className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-xs"
            />
          )}

          {/* Price Summary */}
          <div className="pt-4 border-t border-slate-200 dark:border-white/10 space-y-2">
            {quote ? (
              <>
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{lang === 'ar' ? 'الوزن للقطعة' : 'Weight / unit'}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {quote.weightGramsPerUnit} g
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>{lang === 'ar' ? 'سعر القطعة' : 'Unit price'}</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {formatEGP(quote.unitPrice, lang)}
                  </span>
                </div>
                {quote.discountPercent > 0 && (
                  <div className="flex justify-between text-xs font-bold text-emerald-500">
                    <span>{lang === 'ar' ? 'خصم الكمية' : 'Bulk discount'}</span>
                    <span>-{quote.discountPercent}%</span>
                  </div>
                )}
                <div className="flex items-end justify-between pt-2">
                  <span className="text-sm font-extrabold">
                    {lang === 'ar' ? 'السعر الإجمالي التقديري' : 'Estimated Total'}
                  </span>
                  <span className="text-3xl font-black text-botrix-gradient">
                    {formatEGP(quote.totalPrice, lang)}
                  </span>
                </div>
              </>
            ) : (
              <div className="text-center py-2 text-xs font-bold text-amber-500">
                {lang === 'ar'
                  ? 'سيتم تحديد السعر النهائي بعد مراجعة الملف الهندسي'
                  : 'Final price will be quoted after engineering review'}
              </div>
            )}

            <button
              type="button"
              disabled={!parsedModel}
              onClick={handleAddToCart}
              className="w-full py-3.5 rounded-2xl bg-botrix-gradient text-white font-extrabold text-sm shadow-glow hover:opacity-95 transition flex items-center justify-center gap-2 disabled:opacity-50 mt-2"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>
                {parsedModel && !parsedModel.supportedForPreview
                  ? lang === 'ar'
                    ? 'اطلب تسعير يدوي في السلة'
                    : 'Request Manual Quote'
                  : lang === 'ar'
                    ? 'أضف الطباعة للسلة'
                    : 'Add 3D Print to Cart'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
