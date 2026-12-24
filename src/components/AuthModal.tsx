import React, { useState } from 'react';
import { Lock, Mail, Phone, GraduationCap, User as UserIcon, Sparkles } from 'lucide-react';
import { Modal } from './Modal';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  defaultTab?: 'signin' | 'signup';
  allowedRolesHint?: UserRole[];
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  defaultTab = 'signin',
}) => {
  const { lang, notify } = useApp();
  const { signIn, signUp, isDemoMode, demoQuickLogin } = useAuth();
  const [tab, setTab] = useState<'signin' | 'signup'>(defaultTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [university, setUniversity] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (tab === 'signin') {
        const res = await signIn(email, password);
        if (!res.ok) {
          setError(res.error || 'Error signing in');
        } else {
          notify(lang === 'ar' ? 'تم تسجيل الدخول بنجاح' : 'Signed in successfully');
          onClose();
        }
      } else {
        const res = await signUp({ email, password, fullName, phone, university });
        if (!res.ok) {
          setError(res.error || 'Error creating account');
        } else {
          notify(lang === 'ar' ? 'تم إنشاء حسابك بنجاح!' : 'Account created!');
          onClose();
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemo = (role: UserRole) => {
    demoQuickLogin(role);
    notify(
      lang === 'ar'
        ? `تم الدخول كـ ${role === 'manager' ? 'Manager' : role === 'admin' ? 'Admin' : 'عميل'}`
        : `Signed in as demo ${role}`
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        tab === 'signin'
          ? lang === 'ar'
            ? 'تسجيل الدخول إلى Botrix'
            : 'Sign In to Botrix'
          : lang === 'ar'
            ? 'إنشاء حساب جديد'
            : 'Create Botrix Account'
      }
      maxWidthClass="max-w-md"
    >
      <div className="flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 mb-5">
        <button
          type="button"
          onClick={() => {
            setTab('signin');
            setError('');
          }}
          className={`flex-1 py-2 text-sm font-bold rounded-lg transition ${
            tab === 'signin'
              ? 'bg-white dark:bg-botrix-card text-slate-900 dark:text-white shadow'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {lang === 'ar' ? 'تسجيل الدخول' : 'Sign In'}
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('signup');
            setError('');
          }}
          className={`flex-1 py-2 text-sm font-bold rounded-lg transition ${
            tab === 'signup'
              ? 'bg-white dark:bg-botrix-card text-slate-900 dark:text-white shadow'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          {lang === 'ar' ? 'حساب جديد' : 'Sign Up'}
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3.5">
        {tab === 'signup' && (
          <>
            <label className="block">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1 block">
                {lang === 'ar' ? 'الاسم بالكامل' : 'Full Name'}
              </span>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-slate-400 absolute top-3 start-3" />
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan"
                  placeholder={lang === 'ar' ? 'مثال: أحمد محمد' : 'e.g. Ahmed Mohamed'}
                />
              </div>
            </label>
            <label className="block">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1 block">
                {lang === 'ar' ? 'رقم الهاتف / واتساب' : 'Phone / WhatsApp'}
              </span>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute top-3 start-3" />
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan"
                  placeholder="010xxxxxxxx"
                />
              </div>
            </label>
            <label className="block">
              <span className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1 block">
                {lang === 'ar' ? 'الجامعة / الكلية (اختياري)' : 'University / Faculty (Optional)'}
              </span>
              <div className="relative">
                <GraduationCap className="w-4 h-4 text-slate-400 absolute top-3 start-3" />
                <input
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan"
                  placeholder={lang === 'ar' ? 'هندسة القاهرة' : 'Cairo University'}
                />
              </div>
            </label>
          </>
        )}

        <label className="block">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1 block">
            {lang === 'ar' ? 'البريد الإلكتروني' : 'Email'}
          </span>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute top-3 start-3" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan"
              placeholder="you@example.com"
            />
          </div>
        </label>

        <label className="block">
          <span className="text-xs font-bold text-slate-600 dark:text-slate-300 mb-1 block">
            {lang === 'ar' ? 'كلمة المرور' : 'Password'}
          </span>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute top-3 start-3" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full ps-9 pe-3 py-2.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-sm focus:outline-none focus:border-botrix-cyan"
              placeholder="••••••••"
            />
          </div>
        </label>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-600 dark:text-rose-300 text-xs font-bold">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-botrix-gradient text-white font-extrabold text-sm shadow-glow-sm hover:opacity-95 transition disabled:opacity-60"
        >
          {submitting
            ? '...'
            : tab === 'signin'
              ? lang === 'ar'
                ? 'دخول'
                : 'Sign In'
              : lang === 'ar'
                ? 'إنشاء الحساب'
                : 'Create Account'}
        </button>
      </form>

      {isDemoMode && (
        <div className="mt-5 pt-4 border-t border-slate-200 dark:border-white/10">
          <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2.5">
            <Sparkles className="w-3.5 h-3.5 text-botrix-cyan" />
            {lang === 'ar'
              ? 'وضع التجربة السريع (قبل ربط Supabase .env):'
              : 'Quick Demo Login (before connecting Supabase .env):'}
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => quickDemo('client')}
              className="py-2 px-2 rounded-lg text-xs font-bold bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/25 transition"
            >
              Client
            </button>
            <button
              type="button"
              onClick={() => quickDemo('admin')}
              className="py-2 px-2 rounded-lg text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition"
            >
              Admin
            </button>
            <button
              type="button"
              onClick={() => quickDemo('manager')}
              className="py-2 px-2 rounded-lg text-xs font-bold bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30 hover:bg-purple-500/25 transition"
            >
              Manager
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};
