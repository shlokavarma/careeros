import React, { useState } from 'react';
import {
  ArrowRight,
  Compass,
  Layers,
  Map as MapIcon,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  Target,
} from 'lucide-react';
import { api, setAuthToken } from '../client/api.ts';
import type { UserRecord } from '../shared/types.ts';

interface AuthGateProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  onAuthenticated: (user: UserRecord) => void;
}

const THREE_QUESTIONS = [
  {
    icon: Layers,
    question: 'Where am I now?',
    detail: 'Verified skills separated from self-claims.',
  },
  {
    icon: MapIcon,
    question: 'Where do I go?',
    detail: 'Clear role matches with gap comparison.',
  },
  {
    icon: Target,
    question: 'What do I do next?',
    detail: 'Weekly milestones and guided projects.',
  },
];

export const AuthGate: React.FC<AuthGateProps> = ({
  darkMode,
  onToggleTheme,
  onAuthenticated,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === 'signup'
          ? await api.signup({ fullName, email, password })
          : await api.login({ email, password });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await api.demoLogin();
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start demo mode');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#060D1A] text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#0B1528]">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#0B1528] to-blue-600 flex items-center justify-center text-white shadow-sm">
              <Compass className="w-4 h-4" />
            </div>
            <div>
              <span className="font-display text-base font-bold tracking-tight text-[#0B1528] dark:text-white">
                PATHLY AI
              </span>
              <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 ml-2">
                Career Operating System
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 grid lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Navy Hero Panel */}
        <section className="lg:col-span-7 rounded-2xl overflow-hidden bg-[#0B1528] text-white shadow-xl border border-slate-800 flex flex-col justify-between">
          <div className="relative h-64 sm:h-72 overflow-hidden">
            <img
              src="/src/assets/images/career_graph_editorial_1796275969943.jpg"
              alt="Connected career intelligence architecture"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-80"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1528] via-[#0B1528]/65 to-blue-950/20" />
            <div className="absolute bottom-6 left-7 right-7 space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI-Powered Career Operating System</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white text-balance leading-tight">
                From career confusion to visual, verified clarity.
              </h1>
            </div>
          </div>

          <div className="p-7 space-y-6 bg-gradient-to-b from-[#0B1528] to-[#0E1C36]">
            <div className="grid sm:grid-cols-3 gap-4">
              {THREE_QUESTIONS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.question}
                    className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2"
                  >
                    <Icon className="w-4 h-4 text-blue-400" />
                    <h2 className="text-sm font-semibold text-white">
                      {item.question}
                    </h2>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10 text-xs text-slate-300">
              <span>8 integrated modules · Real skill-gap tracking</span>
              <span className="text-blue-300 font-medium">
                Discover · Roadmap · Build · Jobs
              </span>
            </div>
          </div>
        </section>

        {/* Right Authentication Card */}
        <section className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-7 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mb-6">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  mode === 'login'
                    ? 'bg-white dark:bg-slate-900 text-[#0B1528] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  mode === 'signup'
                    ? 'bg-white dark:bg-slate-900 text-[#0B1528] dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-fullname"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Full name
                  </label>
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Academic or personal email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@university.edu"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={mode === 'signup' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 8 characters' : 'Enter password'}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/50 text-xs text-red-700 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
              >
                <span>
                  {loading
                    ? 'Signing in...'
                    : mode === 'signup'
                      ? 'Create Student Account'
                      : 'Sign In to Workspace'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          <div className="mt-7 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-blue-600" />
                Instant Demo Sandbox
              </span>
              <span className="text-slate-500">Pre-populated</span>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleDemoLogin}
              className="w-full py-2.5 px-4 bg-[#0B1528] hover:bg-[#132240] dark:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-semibold rounded-xl transition-colors whitespace-nowrap"
            >
              Launch Demo Mode (Maya Lin · 1st-Year CS)
            </button>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-blue-600" />
              In-memory session tokens · Demo sandbox isolated from live accounts.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
};
