import { useState } from 'react';
import { useAuth } from '../lib/auth';
import { useLang } from '../i18n';

export default function AuthPage({ onSuccess }: { onSuccess: () => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const { signIn, signUp } = useAuth();
  const { t } = useLang();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setSuccess(''); setLoading(true);
    if (mode === 'login') {
      const err = await signIn(email, password);
      if (err) setError(err); else onSuccess();
    } else {
      const err = await signUp(email, password);
      if (err) setError(err); else { setSuccess(t('auth_check_email')); setMode('login'); }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#667eea] to-[#764ba2] flex items-center justify-center text-white font-black text-2xl mx-auto mb-4">P</div>
          <h1 className="text-2xl font-bold text-white">Predistox</h1>
          <p className="text-[#8888a8] text-sm mt-1">{mode === 'login' ? t('auth_login_desc') : t('auth_register_desc')}</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('auth_email')} required className="w-full px-4 py-3 rounded-xl bg-white/[0.05] border border-white/10 text-white placeholder:text-[#8888a8]/50 focus:outline-none focus:border-[#667eea]/50 transition-all" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t('auth_password')} required minLength={6} className="w-full px-4 py-3 rounded-xl bg-white/[0.05] border border-white/10 text-white placeholder:text-[#8888a8]/50 focus:outline-none focus:border-[#667eea]/50 transition-all" />
          {error && <p className="text-[#ff4757] text-sm">{error}</p>}
          {success && <p className="text-[#00d4aa] text-sm">{success}</p>}
          <button type="submit" disabled={loading} className="w-full py-3 rounded-xl bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white font-semibold hover:shadow-[0_0_25px_rgba(102,126,234,0.3)] transition-all disabled:opacity-50">
            {loading ? '...' : mode === 'login' ? t('login') : t('register')}
          </button>
        </form>
        <p className="text-center text-sm text-[#8888a8] mt-6">
          {mode === 'login' ? t('auth_no_account') : t('auth_has_account')}{' '}
          <button onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }} className="text-[#667eea] hover:underline">
            {mode === 'login' ? t('register') : t('login')}
          </button>
        </p>
      </div>
    </div>
  );
}
