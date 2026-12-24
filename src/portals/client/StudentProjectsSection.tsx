import React, { useState } from 'react';
import { Calendar, Cpu, Rocket, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { buildWhatsAppLink } from '../../lib/format';

export const StudentProjectsSection: React.FC = () => {
  const { lang, notify } = useApp();
  const { user } = useAuth();
  const { createTicket, siteSettings } = useData();
  const [name, setName] = useState(user?.fullName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [projectType, setProjectType] = useState('Graduation Project');
  const [deadline, setDeadline] = useState('');
  const [budget, setBudget] = useState('');
  const [details, setDetails] = useState('');
  const [submittedCode, setSubmittedCode] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ticket = await createTicket({
      userId: user?.id,
      customerName: name || user?.fullName || 'Student',
      customerEmail: email || user?.email || 'student@botrix.com',
      customerPhone: phone || user?.phone,
      subject: `[Project Request] ${projectType}`,
      initialMessage: `نوع المشروع: ${projectType}\nالموعد المطلوب: ${deadline || 'مرن'}\nالميزانية التقريبية: ${budget || 'يُحدد بعد المراجعة'}\n\nالتفاصيل:\n${details}`,
    });
    setSubmittedCode(ticket.ticketNumber);
    setDetails('');
    notify(
      lang === 'ar'
        ? `تم استلام طلب مشروعك برقم ${ticket.ticketNumber}`
        : `Project request submitted! Ticket #${ticket.ticketNumber}`
    );
  };

  return (
    <section id="projects" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
      <div className="glass-card rounded-3xl p-6 sm:p-10 grid lg:grid-cols-12 gap-8 items-center relative overflow-hidden">
        <div className="pointer-events-none absolute -top-16 -end-16 w-72 h-72 bg-botrix-purple/20 rounded-full blur-[100px]" />

        <div className="lg:col-span-5 space-y-4">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-botrix-purple">
            <Rocket className="w-4 h-4" />
            {lang === 'ar' ? 'خدمة مشاريع الطلاب والتخرج' : 'Student & Graduation Projects'}
          </span>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white leading-tight">
            {lang === 'ar'
              ? 'عندك فكرة مشروع؟ هننفذه معاك من الألف للياء'
              : 'Have a Project Idea? We Engineer It End-to-End'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {lang === 'ar'
              ? 'نساعد طلاب الهندسة والحاسبات في تصميم الدوائر و الـ PCB، برمجة Arduino / ESP32 / Raspberry Pi، تصنيع الشاسيه بالـ 3D والليزر، مع شرح كامل للكود جاهز للمناقشة.'
              : 'Full support for engineering & CS students: PCB design, Arduino / ESP32 / Raspberry Pi firmware, 3D/Laser fabrication, plus clear documentation for your defense.'}
          </p>

          <div className="space-y-2.5 pt-2 text-sm font-semibold">
            {[
              { ar: 'تسعير شفاف ومناسب للطلاب + إمكانية الدفع على مراحل', en: 'Student-friendly transparent pricing & milestone payments' },
              { ar: 'متابعة لحظية عبر تذاكر الرسائل أو الواتساب', en: 'Live tracking via Support Tickets & WhatsApp' },
              { ar: 'ضمان تشغيل وشرح كامل قبل يوم المناقشة', en: 'Tested hardware + full code walkthrough before defense' },
            ].map((pt, i) => (
              <div key={i} className="flex items-start gap-2.5">
                <Cpu className="w-4 h-4 text-botrix-cyan mt-0.5 shrink-0" />
                <span>{lang === 'ar' ? pt.ar : pt.en}</span>
              </div>
            ))}
          </div>

          <a
            href={buildWhatsAppLink(
              siteSettings.whatsapp,
              lang === 'ar' ? 'عايز أستفسر عن تنفيذ مشروع طالب' : 'Hi, I need help with a student project'
            )}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 text-sm font-extrabold text-emerald-600 dark:text-emerald-400 hover:underline pt-2"
          >
            {lang === 'ar'
              ? `أو تواصل مباشرة على واتساب: ${siteSettings.whatsapp}`
              : `Or chat directly on WhatsApp: ${siteSettings.whatsapp}`}
          </a>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-3.5 relative z-10">
          {submittedCode && (
            <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300 text-sm font-bold">
              {lang === 'ar'
                ? `✓ تم إرسال طلب المشروع بنجاح! رقم التذكرة: ${submittedCode} — هيرد عليك فريق Botrix قريباً من لوحة الدعم.`
                : `✓ Project request received! Ticket: ${submittedCode} — Botrix team will reply shortly.`}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3.5">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === 'ar' ? 'الاسم بالكامل' : 'Full Name'}
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan"
            />
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={lang === 'ar' ? 'رقم الواتساب' : 'WhatsApp Number'}
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan"
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={lang === 'ar' ? 'البريد الإلكتروني' : 'Email Address'}
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan"
            />
            <select
              value={projectType}
              onChange={(e) => setProjectType(e.target.value)}
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-botrix-card border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan"
            >
              <option value="Graduation Project">
                {lang === 'ar' ? 'مشروع تخرج كامل' : 'Full Graduation Project'}
              </option>
              <option value="UGV / Robot">
                {lang === 'ar' ? 'روبوت أرضي UGV / ميكاترونيكس' : 'UGV / Robotics'}
              </option>
              <option value="Arduino / ESP32">
                {lang === 'ar' ? 'Arduino / ESP32 / IoT' : 'Arduino / ESP32 / IoT'}
              </option>
              <option value="Electronics / PCB">
                {lang === 'ar' ? 'دائرة إلكترونية / تصميم PCB' : 'Electronics / PCB Design'}
              </option>
            </select>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5">
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute top-3.5 start-3.5" />
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full ps-10 pe-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan"
              />
            </div>
            <input
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder={lang === 'ar' ? 'الميزانية التقريبية (ج.م)' : 'Approx. Budget (EGP)'}
              className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan"
            />
          </div>

          <textarea
            required
            rows={4}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder={
              lang === 'ar'
                ? 'اشرح فكرة المشروع، المكونات المطلوبة أو أي تفاصيل تساعدنا نسعر بدقة...'
                : 'Describe your project idea, required components, sensors, or specs...'
            }
            className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan resize-none"
          />

          <button
            type="submit"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-botrix-gradient text-white text-sm font-extrabold shadow-glow-sm hover:opacity-95 transition"
          >
            <Send className="w-4 h-4" />
            <span>{lang === 'ar' ? 'إرسال طلب تسعير المشروع' : 'Submit Project Request'}</span>
          </button>
        </form>
      </div>
    </section>
  );
};
