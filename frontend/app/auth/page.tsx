'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import api from '@/lib/api';
import { setAuth } from '@/lib/auth';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import Logo from '@/components/Logo';

export default function AuthPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });

  useEffect(() => { setMounted(true); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const endpoint = isLogin ? '/auth/login' : '/auth/signup';
      const payload = isLogin ? { email: form.email, password: form.password } : form;
      const { data } = await api.post(endpoint, payload);
      setAuth(data.token, data.user);
      toast.success(isLogin ? 'Welcome back!' : 'Account created!');
      router.push('/products');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        'Something went wrong';
      toast.error(Array.isArray(msg) ? msg[0] : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen flex overflow-hidden bg-[var(--bg-main)]">

      {/* LEFT PANEL */}
      <div className="hidden lg:flex lg:w-[50%] relative overflow-hidden flex-col justify-start gap-16 px-14 py-14">

        {/* Dark High-Tech Background image */}
        <div className="absolute inset-0"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=900&q=80)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }} />

        {/* Deep dark overlay */}
        <div className="absolute inset-0"
          style={{
            background: 'linear-gradient(to top, rgba(11,15,25,0.95) 0%, rgba(19,27,42,0.8) 50%, rgba(11,15,25,0.6) 100%)',
          }} />

        {/* TOP: Logo */}
        <div className={`relative z-10 flex items-center gap-3 ${mounted ? 'animate-slide-up' : 'opacity-0'}`}>
          <Logo size="lg" variant="dark" showText={false} />
          <div>
            <h1 className="text-2xl font-black tracking-tight leading-none text-white">
              Health<span className="text-[var(--accent-2)]">Care</span>
            </h1>
            <p className="text-[var(--text-secondary)] font-semibold uppercase tracking-[0.32em] text-[9px] mt-1">AI Platform</p>
          </div>
        </div>

        {/* MIDDLE: Main content */}
        <div className={`relative z-10 ${mounted ? 'animate-slide-up delay-100' : 'opacity-0'}`}>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-5"
            style={{ background: 'var(--border-light)', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent-2)] animate-pulse" />
            <span className="text-white/80 text-xs font-semibold tracking-wide">Next-Gen Health Tech</span>
          </div>

          <h2 className="text-white font-black leading-[1.15] mb-4 text-5xl">
            Smarter Health<br />
            <span className="gradient-text">Starts Here.</span>
          </h2>

          <p className="text-[var(--text-secondary)] text-[15px] leading-relaxed max-w-[300px]">
            Shop verified medical products, get AI-powered health guidance, and manage your wellness — all in one secure place.
          </p>
        </div>

        {/* BOTTOM: Stats row */}
        <div className={`relative z-10 ${mounted ? 'animate-slide-up delay-200' : 'opacity-0'}`}>
          <div className="flex items-center gap-8">
            <div>
              <p className="text-white text-xl font-black leading-none">500+</p>
              <p className="text-[var(--text-secondary)] text-xs mt-1 tracking-wide">Products</p>
            </div>
            <div className="w-px h-8 rounded-full bg-[var(--border-light)]" />
            <div>
              <p className="text-white text-xl font-black leading-none">24/7</p>
              <p className="text-[var(--text-secondary)] text-xs mt-1 tracking-wide">AI Support</p>
            </div>
            <div className="w-px h-8 rounded-full bg-[var(--border-light)]" />
            <div>
              <p className="text-[var(--accent-1)] text-xl font-black leading-none">100%</p>
              <p className="text-[var(--text-secondary)] text-xs mt-1 tracking-wide">Secure</p>
            </div>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-8 relative noise">
        {/* Subtle glow behind card */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full pointer-events-none opacity-20 blur-[80px]"
          style={{ background: 'var(--accent-2)' }} />

        <div className={`w-full max-w-sm relative z-10 ${mounted ? 'animate-slide-in-right' : 'opacity-0'}`}>

          {/* Mobile logo */}
          <div className="lg:hidden flex items-center gap-3 mb-6">
            <Logo size="sm" variant="dark" />
          </div>

          {/* Card */}
          <div className="rounded-3xl p-6 sm:p-7 glass-solid relative overflow-hidden">
            {/* Top border highlight */}
            <div className="absolute top-0 left-0 right-0 h-[2px]" style={{ background: 'linear-gradient(90deg, var(--accent-1), var(--accent-2))' }} />

            {/* Tab switcher */}
            <div className="flex rounded-2xl p-1 mb-6 bg-[var(--bg-main)] border border-[var(--border-light)]">
              {['Sign In', 'Sign Up'].map((tab, i) => (
                <button key={tab}
                  onClick={() => setIsLogin(i === 0)}
                  className={`flex-1 py-2 rounded-xl text-sm font-bold transition-all duration-300 ${
                    (i === 0) === isLogin ? 'text-white shadow-lg btn-primary' : 'text-[var(--text-secondary)] hover:text-white'
                  }`}>
                  {tab}
                </button>
              ))}
            </div>

            <h2 className="text-xl font-black mb-0.5 text-white">
              {isLogin ? 'Welcome back 👋' : 'Join HealthCare Shop'}
            </h2>
            <p className="text-xs mb-5 text-[var(--text-secondary)]">
              {isLogin ? 'Sign in to continue your health journey' : 'Start your wellness journey today'}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div className="animate-slide-up">
                  <label className="block text-xs font-bold uppercase tracking-widest mb-1.5 text-[var(--text-secondary)]">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Your Name"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-4 py-3 rounded-2xl input-dark text-sm"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-1.5 text-[var(--text-secondary)]">Email</label>
                <input
                  type="email"
                  required
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-4 py-3 rounded-2xl input-dark text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-widest mb-1.5 text-[var(--text-secondary)]">Password</label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    className="w-full px-4 py-3 rounded-2xl input-dark text-sm pr-12"
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-white transition-colors">
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl font-bold text-sm mt-2 flex items-center justify-center gap-2 group btn-primary">
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Please wait...
                  </>
                ) : (
                  <>
                    {isLogin ? 'Sign In' : 'Create Account'}
                    <ArrowRight size={15} className="group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </form>

            <div className="mt-6 flex items-center gap-3">
              <div className="flex-1 h-px bg-[var(--border-light)]" />
              <span className="text-xs font-medium text-[var(--text-secondary)]">or</span>
              <div className="flex-1 h-px bg-[var(--border-light)]" />
            </div>

            <p className="mt-5 text-center text-sm text-[var(--text-secondary)]">
              {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
              <button
                onClick={() => setIsLogin(!isLogin)}
                className="font-bold hover:underline underline-offset-2 text-[var(--accent-2)]">
                {isLogin ? 'Sign up free' : 'Sign in'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
