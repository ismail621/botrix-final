import React, { useState } from 'react';
import { CheckCircle2, Clock, GraduationCap, ShoppingCart, Users } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useCart } from '../../context/CartContext';
import { useData } from '../../context/DataContext';
import { formatEGP } from '../../lib/format';
import { Modal } from '../../components/Modal';
import type { Course } from '../../types';

export const CoursesSection: React.FC = () => {
  const { lang, notify } = useApp();
  const { courses } = useData();
  const { addItem } = useCart();
  const [selected, setSelected] = useState<Course | null>(null);
  const [filter, setFilter] = useState<string>('all');

  const activeCourses = courses.filter(
    (c) => c.isActive && (filter === 'all' || c.category === filter)
  );

  const handleEnroll = (course: Course) => {
    addItem({
      type: 'course',
      titleAr: `كورس: ${course.titleAr}`,
      titleEn: `Course: ${course.titleEn}`,
      quantity: 1,
      unitPrice: course.price,
      totalPrice: course.price,
      specs: {
        category: course.category,
        duration: `${course.durationHours}h`,
        sessions: course.sessionsCount,
      },
    });
    notify(
      lang === 'ar'
        ? `تم إضافة "${course.titleAr}" إلى السلة`
        : `Added "${course.titleEn}" to cart`
    );
  };

  return (
    <section id="courses" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-botrix-blue dark:text-botrix-cyan mb-2">
            <GraduationCap className="w-4 h-4" />
            {lang === 'ar' ? 'أكاديمية Botrix' : 'Botrix Academy'}
          </span>
          <h2 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">
            {lang === 'ar' ? 'الكورسات والمسارات العملية' : 'Hands-On Engineering Courses'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">
            {lang === 'ar'
              ? 'محتوى متجدد يتم إدارته مباشرة من لوحة التحكم — احجز مكانك الآن.'
              : 'Live catalog managed directly from the Manager dashboard — enroll online.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', ar: 'الكل', en: 'All' },
            { id: 'electronics', ar: 'Electronics', en: 'Electronics' },
            { id: 'arduino', ar: 'Arduino', en: 'Arduino' },
            { id: 'ugv', ar: 'UGV', en: 'UGV' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition ${
                filter === tab.id
                  ? 'bg-botrix-gradient text-white border-transparent shadow-glow-sm'
                  : 'bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300'
              }`}
            >
              {lang === 'ar' ? tab.ar : tab.en}
            </button>
          ))}
        </div>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {activeCourses.map((course) => (
          <div
            key={course.id}
            className="glass-card rounded-3xl overflow-hidden flex flex-col hover:border-botrix-cyan/50 transition shadow-sm hover:shadow-glow-sm"
          >
            <div className="h-36 bg-gradient-to-br from-botrix-cyan/25 via-botrix-blue/20 to-botrix-purple/30 relative p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-slate-900/75 text-botrix-cyan text-[11px] font-extrabold uppercase">
                  {course.category}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-white/85 dark:bg-slate-900/75 text-slate-800 dark:text-white text-[11px] font-bold">
                  {lang === 'ar' ? course.levelAr : course.levelEn}
                </span>
              </div>
              <div className="flex items-center gap-4 text-xs font-bold text-slate-800 dark:text-white/90">
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {course.durationHours} {lang === 'ar' ? 'ساعة' : 'hrs'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" />
                  {course.seatsAvailable} {lang === 'ar' ? 'مقعد متاح' : 'seats left'}
                </span>
              </div>
            </div>

            <div className="p-6 flex-1 flex flex-col">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white mb-2">
                {lang === 'ar' ? course.titleAr : course.titleEn}
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4 flex-1">
                {lang === 'ar' ? course.descriptionAr : course.descriptionEn}
              </p>

              <div className="flex items-end justify-between gap-3 pt-4 border-t border-slate-200 dark:border-white/10">
                <div>
                  {course.originalPrice && course.originalPrice > course.price && (
                    <div className="text-xs line-through text-slate-400">
                      {formatEGP(course.originalPrice, lang)}
                    </div>
                  )}
                  <div className="text-2xl font-black text-botrix-gradient">
                    {formatEGP(course.price, lang)}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelected(course)}
                    className="px-3 py-2.5 rounded-xl text-xs font-bold border border-slate-200 dark:border-white/15 hover:border-botrix-cyan/50 transition"
                  >
                    {lang === 'ar' ? 'المنهج' : 'Syllabus'}
                  </button>
                  <button
                    onClick={() => handleEnroll(course)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-botrix-gradient text-white text-xs font-extrabold shadow-glow-sm hover:opacity-95 transition"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'احجز' : 'Enroll'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Syllabus Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={
          selected ? (lang === 'ar' ? selected.titleAr : selected.titleEn) : ''
        }
      >
        {selected && (
          <div className="space-y-5">
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {lang === 'ar' ? selected.descriptionAr : selected.descriptionEn}
            </p>
            <div>
              <h4 className="font-extrabold text-sm mb-3 text-botrix-blue dark:text-botrix-cyan">
                {lang === 'ar' ? 'محتوى الكورس بالتفصيل:' : 'Course Syllabus:'}
              </h4>
              <ul className="space-y-2.5">
                {(lang === 'ar' ? selected.syllabusAr : selected.syllabusEn).map((line, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 mt-0.5 shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-white/10">
              <div className="text-2xl font-black text-botrix-gradient">
                {formatEGP(selected.price, lang)}
              </div>
              <button
                onClick={() => {
                  handleEnroll(selected);
                  setSelected(null);
                }}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-botrix-gradient text-white text-sm font-extrabold shadow-glow-sm"
              >
                <ShoppingCart className="w-4 h-4" />
                {lang === 'ar' ? 'أضف الكورس للسلة' : 'Add Course to Cart'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
};
