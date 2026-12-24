import React from 'react';
import { Award, Cpu } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useData } from '../../context/DataContext';

export const PortfolioSection: React.FC = () => {
  const { lang } = useApp();
  const { portfolio } = useData();
  const active = portfolio.filter((p) => p.isActive);

  return (
    <section id="portfolio" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
      <div className="text-center max-w-2xl mx-auto mb-10">
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-botrix-blue dark:text-botrix-cyan mb-2">
          <Award className="w-4 h-4" />
          {lang === 'ar' ? 'معرض أعمال Botrix' : 'Selected Projects'}
        </span>
        <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
          {lang === 'ar' ? 'مشاريع ونماذج تم تنفيذها بالفعل' : 'Real Builds Engineered at Botrix'}
        </h2>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {active.map((item) => (
          <div
            key={item.id}
            className="glass-card rounded-3xl overflow-hidden hover:-translate-y-1 transition shadow-sm hover:shadow-glow-sm flex flex-col"
          >
            <div
              className={`h-32 bg-gradient-to-br ${item.accentColor} p-5 flex items-end justify-between text-white`}
            >
              <Cpu className="w-10 h-10 opacity-85" />
              <span className="px-2.5 py-1 rounded-full bg-black/30 backdrop-blur text-[10px] font-extrabold uppercase">
                {item.category}
              </span>
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white mb-1.5">
                {lang === 'ar' ? item.titleAr : item.titleEn}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-3 flex-1">
                {lang === 'ar' ? item.descriptionAr : item.descriptionEn}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/5 text-[10px] font-bold text-slate-600 dark:text-slate-300"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
