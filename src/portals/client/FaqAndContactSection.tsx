import React, { useState } from 'react';
import { ChevronDown, Facebook, MapPin, MessageCircle, Phone, Send, Clock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { buildWhatsAppLink } from '../../lib/format';

export const FaqAndContactSection: React.FC = () => {
  const { lang, notify } = useApp();
  const { user } = useAuth();
  const { siteSettings, createTicket } = useData();
  const [openFaq, setOpenFaq] = useState<number>(0);

  const [name, setName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [ticketCode, setTicketCode] = useState('');

  const faqs = [
    {
      qAr: 'إيه هي صيغ الملفات المقبولة للطباعة 3D والليزر؟',
      qEn: 'Which file formats do you support for 3D & laser?',
      aAr: 'للمعاينة والتسعير الفوري: STL, OBJ, 3MF, GLB/GLTF للـ 3D، و DXF, SVG لليزر. ولو معاك STEP أو SLDPRT أو AI/CDR ارفعها وهيوصلك تسعير يدوي سريع.',
      aEn: 'Instant preview & pricing: STL, OBJ, 3MF, GLB/GLTF for 3D, and DXF/SVG for laser. STEP, SLDPRT, AI & CDR are accepted for manual quoting.',
    },
    {
      qAr: 'إزاي أدفع وأتابع حالة الطلب؟',
      qEn: 'How can I pay and track my order?',
      aAr: 'تقدر تدفع عربون 50% أو المبلغ كامل عن طريق InstaPay أو Vodafone Cash وترفع إيصال التحويل، أو كاش عند الاستلام. ومن حسابك تقدر تتابع كل مرحلة لحد الشحن.',
      aEn: 'Pay a 50% deposit or full amount via InstaPay / Vodafone Cash (upload receipt) or cash on pickup. Track every stage live from your profile.',
    },
    {
      qAr: 'هل في شحن للمحافظات؟',
      qEn: 'Do you ship nationwide across Egypt?',
      aAr: 'أيوة! بنشحن للقاهرة والجيزة والإسكندرية والدلتا وباقي المحافظات مع إمكانية الاستلام المباشر من المقر.',
      aEn: 'Yes! We deliver to Cairo, Giza, Alexandria, Delta, and all Egyptian governorates, plus direct workshop pickup.',
    },
  ];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const ticket = await createTicket({
      userId: user?.id,
      customerName: name || user?.fullName || 'Visitor',
      customerEmail: email || user?.email || 'visitor@botrix.com',
      customerPhone: phone,
      subject: subject || (lang === 'ar' ? 'استفسار عام' : 'General Inquiry'),
      initialMessage: body,
    });
    setTicketCode(ticket.ticketNumber);
    setSubject('');
    setBody('');
    notify(
      lang === 'ar'
        ? `تم إرسال رسالتك! رقم التذكرة ${ticket.ticketNumber}`
        : `Message sent! Ticket ${ticket.ticketNumber}`
    );
  };

  return (
    <section id="contact" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-12">
      {/* FAQ */}
      <div className="max-w-3xl mx-auto space-y-3">
        <h2 className="text-3xl font-black text-center mb-6">
          {lang === 'ar' ? 'الأسئلة الشائعة' : 'Frequently Asked Questions'}
        </h2>
        {faqs.map((f, idx) => (
          <div key={idx} className="glass-card rounded-2xl overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
              className="w-full px-5 py-4 flex items-center justify-between text-start font-extrabold text-sm"
            >
              <span>{lang === 'ar' ? f.qAr : f.qEn}</span>
              <ChevronDown
                className={`w-4 h-4 text-botrix-cyan transition-transform ${
                  openFaq === idx ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openFaq === idx && (
              <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'ar' ? f.aAr : f.aEn}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Contact + Support Ticket */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 glass-card rounded-3xl p-7 space-y-5">
          <h3 className="text-2xl font-black">
            {lang === 'ar' ? 'تواصل مع Botrix' : 'Contact Botrix'}
          </h3>
          <div className="space-y-4 text-sm">
            <a
              href={buildWhatsAppLink(siteSettings.whatsapp)}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 hover:border-emerald-500 transition"
            >
              <MessageCircle className="w-5 h-5 text-emerald-500 shrink-0" />
              <div>
                <div className="font-extrabold">WhatsApp</div>
                <div className="text-xs text-slate-500 dark:text-slate-300" dir="ltr">
                  {siteSettings.whatsapp}
                </div>
              </div>
            </a>

            <a
              href={siteSettings.facebookUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 p-3.5 rounded-2xl bg-blue-500/10 border border-blue-500/25 hover:border-blue-500 transition"
            >
              <Facebook className="w-5 h-5 text-blue-500 shrink-0" />
              <div>
                <div className="font-extrabold">Facebook Page</div>
                <div className="text-xs text-slate-500 dark:text-slate-300">
                  {lang === 'ar' ? 'تابع أحدث المشاريع والعروض' : 'Follow latest builds & offers'}
                </div>
              </div>
            </a>

            <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
              <Phone className="w-4 h-4 text-botrix-cyan shrink-0" />
              <span dir="ltr">{siteSettings.phone}</span>
            </div>
            <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
              <MapPin className="w-4 h-4 text-botrix-purple shrink-0" />
              <span>{lang === 'ar' ? siteSettings.addressAr : siteSettings.addressEn}</span>
            </div>
            <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300">
              <Clock className="w-4 h-4 text-botrix-blue shrink-0" />
              <span>{lang === 'ar' ? siteSettings.workingHoursAr : siteSettings.workingHoursEn}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSend} className="lg:col-span-7 glass-card rounded-3xl p-7 space-y-4">
          <h3 className="text-xl font-black">
            {lang === 'ar' ? 'ابعت رسالة للدعم الفني' : 'Send a Message to Support'}
          </h3>
          <p className="text-xs text-slate-500">
            {lang === 'ar'
              ? 'رسالتك بتوصل فوراً لفريق الـ Admin والـ Manager وهيردوا عليك في نفس التذكرة.'
              : 'Your message goes straight to our Admin & Manager inbox for fast reply.'}
          </p>

          {ticketCode && (
            <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-300 text-xs font-bold">
              {lang === 'ar'
                ? `✓ وصلت رسالتك بنجاح! رقم التذكرة: ${ticketCode}`
                : `✓ Message received! Ticket: ${ticketCode}`}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === 'ar' ? 'الاسم' : 'Your Name'}
              className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan"
            />
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={lang === 'ar' ? 'رقم الهاتف / واتساب' : 'Phone / WhatsApp'}
              className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}
              className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan"
            />
            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={lang === 'ar' ? 'الموضوع' : 'Subject'}
              className="px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan"
            />
          </div>
          <textarea
            required
            rows={4}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder={lang === 'ar' ? 'اكتب رسالتك أو استفسارك...' : 'Write your message...'}
            className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan resize-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-botrix-gradient text-white text-sm font-extrabold shadow-glow-sm hover:opacity-95 transition"
          >
            <Send className="w-4 h-4" />
            <span>{lang === 'ar' ? 'إرسال الرسالة' : 'Send Message'}</span>
          </button>
        </form>
      </div>
    </section>
  );
};
