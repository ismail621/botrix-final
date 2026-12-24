import React, { useState } from 'react';
import { BadgeCheck, Search, ShieldX } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useData } from '../../context/DataContext';
import type { Certificate } from '../../types';

export const CertificateVerifySection: React.FC = () => {
  const { lang } = useApp();
  const { certificates } = useData();
  const [query, setQuery] = useState('');
  const [checked, setChecked] = useState(false);
  const [result, setResult] = useState<Certificate | null>(null);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = query.trim().toUpperCase();
    const found = certificates.find((c) => c.code.toUpperCase() === cleaned) || null;
    setResult(found);
    setChecked(true);
  };

  return (
    <section id="verify" className="max-w-4xl mx-auto px-4 sm:px-6 py-14">
      <div className="glass-card rounded-3xl p-6 sm:p-10 text-center space-y-5">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-botrix-gradient flex items-center justify-center text-white shadow-glow-sm">
          <BadgeCheck className="w-6 h-6" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-black">
          {lang === 'ar' ? 'التحقق من شهادات Botrix' : 'Verify a Botrix Certificate'}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto">
          {lang === 'ar'
            ? 'أدخل كود الشهادة للتأكد من اعتمادها الرسمي (مثال للتجربة: BTX-2026-001)'
            : 'Enter a certificate code to verify authenticity (demo: BTX-2026-001)'}
        </p>

        <form onSubmit={handleVerify} className="max-w-md mx-auto flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="BTX-2026-001"
            className="flex-1 px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm font-bold focus:outline-none focus:border-botrix-cyan uppercase"
            dir="ltr"
          />
          <button
            type="submit"
            className="px-5 py-3 rounded-xl bg-botrix-gradient text-white text-sm font-extrabold inline-flex items-center gap-1.5 shadow-glow-sm"
          >
            <Search className="w-4 h-4" />
            <span>{lang === 'ar' ? 'تحقق' : 'Verify'}</span>
          </button>
        </form>

        {checked && (
          <div className="max-w-md mx-auto mt-4">
            {result && result.isValid ? (
              <div className="p-5 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-start space-y-1.5">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-300 font-extrabold text-sm">
                  <BadgeCheck className="w-5 h-5" />
                  <span>{lang === 'ar' ? 'شهادة معتمدة وصحيحة ✓' : 'Verified Authentic Certificate ✓'}</span>
                </div>
                <div className="text-sm font-bold pt-1">{result.studentName}</div>
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  {lang === 'ar' ? result.courseTitleAr : result.courseTitleEn}
                </div>
                <div className="flex justify-between text-xs pt-2 text-slate-500 dark:text-slate-400">
                  <span>{result.code}</span>
                  <span>
                    {result.grade} · {result.issuedAt}
                  </span>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-sm font-bold inline-flex items-center gap-2">
                <ShieldX className="w-5 h-5" />
                <span>
                  {lang === 'ar'
                    ? 'لم يتم العثور على شهادة بهذا الكود'
                    : 'No valid certificate found for this code'}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
