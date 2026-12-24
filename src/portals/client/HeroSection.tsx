import React from 'react';
import { ArrowLeft, ArrowRight, Box, Cpu, GraduationCap, Scissors, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useData } from '../../context/DataContext';

export const HeroSection: React.FC = () => {
  const { lang } = useApp();
  const { siteSettings, courses } = useData();
  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <section id="top" className="relative overflow-hidden py-14 sm:py-22 grid-pattern">
      {/* Ambient Gradient Orbs */}
      <div className="pointer-events-none absolute -top-24 start-1/4 w-96 h-96 bg-botrix-cyan/20 rounded-full blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-24 end-1/4 w-96 h-96 bg-botrix-purple/20 rounded-full blur-[120px]" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 space-y-6 text-center lg:text-start">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/80 dark:bg-white/5 border border-botrix-cyan/30 text-xs font-extrabold text-botrix-blue dark:text-botrix-cyan shadow-sm">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? siteSettings.taglineAr : siteSettings.taglineEn}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black leading-[1.15] tracking-tight text-slate-900 dark:text-white">
            {lang === 'ar' ? siteSettings.heroTitleAr : siteSettings.heroTitleEn}{' '}
            <span className="text-botrix-gradient">{siteSettings.brandName}</span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
            {lang === 'ar' ? siteSettings.heroSubtitleAr : siteSettings.heroSubtitleEn}
          </p>

          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3">
            <a
              href="#quote-3d"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-botrix-gradient text-white font-extrabold text-sm shadow-glow hover:scale-[1.02] transition"
            >
              <Box className="w-4 h-4" />
              <span>{lang === 'ar' ? 'ارفع ملف 3D واحسب السعر' : 'Instant 3D Print Quote'}</span>
              <Arrow className="w-4 h-4" />
            </a>
            <a
              href="#quote-laser"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white dark:bg-white/5 border border-slate-300 dark:border-white/15 font-extrabold text-sm hover:border-botrix-purple transition"
            >
              <Scissors className="w-4 h-4 text-botrix-purple" />
              <span>{lang === 'ar' ? 'حاسبة تقطيع الليزر' : 'Laser Cut Quote'}</span>
            </a>
            <a
              href="#courses"
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl text-sm font-extrabold text-botrix-blue dark:text-botrix-cyan hover:underline"
            >
              <GraduationCap className="w-4 h-4" />
              <span>{lang === 'ar' ? 'تصفح الكورسات' : 'Explore Courses'}</span>
            </a>
          </div>

          <div className="pt-4 grid grid-cols-3 gap-4 max-w-lg mx-auto lg:mx-0">
            <div className="glass-card rounded-2xl p-3 text-center">
              <div className="text-xl sm:text-2xl font-black text-botrix-gradient">
                {courses.filter((c) => c.isActive).length}+
              </div>
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {lang === 'ar' ? 'مسارات عملية' : 'Practical Tracks'}
              </div>
            </div>
            <div className="glass-card rounded-2xl p-3 text-center">
              <div className="text-xl sm:text-2xl font-black text-botrix-gradient">24h</div>
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {lang === 'ar' ? 'تسعير وتنفيذ سريع' : 'Fast Prototyping'}
              </div>
            </div>
            <div className="glass-card rounded-2xl p-3 text-center">
              <div className="text-xl sm:text-2xl font-black text-botrix-gradient">100%</div>
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                {lang === 'ar' ? 'دعم هندسي للطلاب' : 'Student Support'}
              </div>
            </div>
          </div>
        </div>

        {/* Hero Visual Card featuring actual Botrix logo */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="relative w-full max-w-sm">
            <div className="absolute -inset-2 rounded-[2.2rem] bg-botrix-gradient opacity-30 blur-2xl animate-pulse-slow" />
            <div className="relative glass-card rounded-[2rem] p-7 text-center animate-float shadow-2xl">
              <div className="w-44 h-44 mx-auto rounded-full p-1 bg-botrix-gradient shadow-glow mb-5">
                <img
                  src="/assets/botrix-logo.jpg"
                  alt="Botrix Logo"
                  className="w-full h-full rounded-full object-cover bg-white"
                />
              </div>
              <div className="text-2xl font-black">
                <span>Botri</span>
                <span className="text-botrix-gradient">x</span>
              </div>
              <p className="text-xs tracking-[0.25em] font-bold text-slate-500 dark:text-botrix-cyan mt-1">
                ROBOTICS & AI
              </p>

              <div className="mt-5 grid grid-cols-2 gap-2.5 text-xs font-bold">
                <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-botrix-cyan shrink-0" />
                  <span>Electronics & PCB</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-botrix-purple shrink-0" />
                  <span>Arduino & UGV</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 flex items-center gap-2">
                  <Box className="w-4 h-4 text-botrix-blue shrink-0" />
                  <span>3D Printing</span>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-white/5 flex items-center gap-2">
                  <Scissors className="w-4 h-4 text-fuchsia-500 shrink-0" />
                  <span>Laser Cutting</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
