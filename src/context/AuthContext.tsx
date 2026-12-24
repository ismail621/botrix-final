import React, { createContext, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { SEED_USERS } from '../lib/seedData';
import { generateId } from '../lib/format';
import type { UserProfile, UserRole } from '../types';

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  isDemoMode: boolean;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string; user?: UserProfile }>;
  signUp: (data: {
    email: string;
    password: string;
    fullName: string;
    phone: string;
    university?: string;
  }) => Promise<{ ok: boolean; error?: string; user?: UserProfile }>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<Pick<UserProfile, 'fullName' | 'phone' | 'university'>>) => Promise<void>;
  demoQuickLogin: (role: UserRole) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);
const DEMO_SESSION_KEY = 'botrix_demo_session_v1';
const DEMO_ACCOUNTS_KEY = 'botrix_demo_accounts_v1';

type DemoAccount = UserProfile & { password: string };

function loadDemoAccounts(): DemoAccount[] {
  try {
    const raw = localStorage.getItem(DEMO_ACCOUNTS_KEY);
    if (raw) return JSON.parse(raw) as DemoAccount[];
  } catch {
    // ignore
  }
  const initial: DemoAccount[] = [
    { ...SEED_USERS[0], password: 'manager123' },
    { ...SEED_USERS[1], password: 'admin123' },
    { ...SEED_USERS[2], password: 'client123' },
  ];
  localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify(initial));
  return initial;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      let mounted = true;
      supabase.auth.getSession().then(async ({ data }) => {
        if (!mounted) return;
        if (data.session?.user) {
          const { data: profile } = await supabase!
            .from('profiles')
            .select('*')
            .eq('id', data.session.user.id)
            .single();
          if (profile && mounted) {
            setUser({
              id: profile.id,
              email: profile.email,
              fullName: profile.full_name || profile.email,
              phone: profile.phone || '',
              university: profile.university || '',
              role: profile.role as UserRole,
              createdAt: profile.created_at,
            });
          }
        }
        setLoading(false);
      });

      const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (!session?.user) {
          setUser(null);
          return;
        }
        const { data: profile } = await supabase!
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
        if (profile) {
          setUser({
            id: profile.id,
            email: profile.email,
            fullName: profile.full_name || profile.email,
            phone: profile.phone || '',
            university: profile.university || '',
            role: profile.role as UserRole,
            createdAt: profile.created_at,
          });
        }
      });

      return () => {
        mounted = false;
        sub.subscription.unsubscribe();
      };
    }

    // Demo mode
    try {
      const saved = localStorage.getItem(DEMO_SESSION_KEY);
      if (saved) setUser(JSON.parse(saved) as UserProfile);
    } catch {
      // ignore
    }
    setLoading(false);
  }, []);

  const signIn: AuthContextValue['signIn'] = async (email, password) => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error || !data.user) return { ok: false, error: error?.message || 'Sign in failed' };
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();
      const mapped: UserProfile = {
        id: data.user.id,
        email: data.user.email || email,
        fullName: profile?.full_name || email,
        phone: profile?.phone || '',
        university: profile?.university || '',
        role: (profile?.role as UserRole) || 'client',
        createdAt: profile?.created_at || new Date().toISOString(),
      };
      setUser(mapped);
      return { ok: true, user: mapped };
    }

    const accounts = loadDemoAccounts();
    const match = accounts.find(
      (a) => a.email.toLowerCase() === email.trim().toLowerCase() && a.password === password
    );
    if (!match) {
      return { ok: false, error: 'بيانات الدخول غير صحيحة / Invalid email or password' };
    }
    const { password: _pw, ...profile } = match;
    setUser(profile);
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(profile));
    return { ok: true, user: profile };
  };

  const signUp: AuthContextValue['signUp'] = async ({ email, password, fullName, phone, university }) => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, phone },
        },
      });
      if (error || !data.user) return { ok: false, error: error?.message || 'Sign up failed' };
      if (university) {
        await supabase.from('profiles').update({ university }).eq('id', data.user.id);
      }
      const mapped: UserProfile = {
        id: data.user.id,
        email,
        fullName,
        phone,
        university,
        role: 'client',
        createdAt: new Date().toISOString(),
      };
      setUser(mapped);
      return { ok: true, user: mapped };
    }

    const accounts = loadDemoAccounts();
    if (accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase())) {
      return { ok: false, error: 'البريد الإلكتروني مسجل بالفعل / Email already registered' };
    }
    const newAccount: DemoAccount = {
      id: generateId('usr'),
      email: email.trim(),
      fullName: fullName.trim(),
      phone: phone.trim(),
      university: university?.trim(),
      role: 'client',
      createdAt: new Date().toISOString(),
      password,
    };
    localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify([...accounts, newAccount]));
    const { password: _pw, ...profile } = newAccount;
    setUser(profile);
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(profile));
    return { ok: true, user: profile };
  };

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    localStorage.removeItem(DEMO_SESSION_KEY);
  };

  const updateProfile: AuthContextValue['updateProfile'] = async (patch) => {
    if (!user) return;
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('profiles')
        .update({
          full_name: patch.fullName ?? user.fullName,
          phone: patch.phone ?? user.phone,
          university: patch.university ?? user.university,
        })
        .eq('id', user.id);
    } else {
      const accounts = loadDemoAccounts().map((a) =>
        a.id === user.id ? { ...a, ...patch } : a
      );
      localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify(accounts));
    }
    const updated = { ...user, ...patch };
    setUser(updated);
    localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(updated));
  };

  const demoQuickLogin = (role: UserRole) => {
    if (isSupabaseConfigured) return;
    const accounts = loadDemoAccounts();
    const match = accounts.find((a) => a.role === role);
    if (match) {
      const { password: _pw, ...profile } = match;
      setUser(profile);
      localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(profile));
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isDemoMode: !isSupabaseConfigured,
        signIn,
        signUp,
        signOut,
        updateProfile,
        demoQuickLogin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
