import { LangProvider, useLang } from './i18n';
import { AuthProvider, useAuth } from './lib/auth';
import { useState } from 'react';
import LandingPage from './pages/LandingPage';
import AnalysisPage from './pages/AnalysisPage';
import BusinessModelPage from './pages/BusinessModelPage';
import AuthPage from './pages/AuthPage';
import AdminPage from './pages/AdminPage';
import GuidePage from './pages/GuidePage';

type Page = 'landing' | 'analysis' | 'business' | 'auth' | 'admin' | 'guide';

function AppContent() {
  const [page, setPage] = useState<Page>('landing');
  const { lang, setLang, t } = useLang();
  const { user, profile, signOut, loading } = useAuth();

  if (loading) return <div className="min-h-screen bg-[#0a0a1a] flex items-center justify-center"><div className="w-8 h-8 border-2 border-[#667eea] border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="min-h-screen bg-[#0a0a1a] text-[#e8e8f0]">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-white/10 bg-[#0a0a1a]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <button onClick={() => setPage('landing')} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#667eea] to-[#764ba2] flex items-center justify-center text-white font-bold text-sm">P</div>
            <span className="text-xl font-bold bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent">Predistox</span>
          </button>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage('landing')} className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${page === 'landing' ? 'bg-white/10 text-white' : 'text-[#8888a8] hover:text-white hover:bg-white/5'}`}>{t('home')}</button>
            <button onClick={() => user ? setPage('analysis') : setPage('auth')} className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${page === 'analysis' ? 'bg-white/10 text-white' : 'text-[#8888a8] hover:text-white hover:bg-white/5'}`}>{t('analyze')}</button>
            <button onClick={() => setPage('guide')} className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${page === 'guide' ? 'bg-white/10 text-white' : 'text-[#8888a8] hover:text-white hover:bg-white/5'}`}>Academia</button>
            <button onClick={() => setPage('business')} className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${page === 'business' ? 'bg-white/10 text-white' : 'text-[#8888a8] hover:text-white hover:bg-white/5'}`}>{t('pricing')}</button>
            {profile?.role === 'admin' && <button onClick={() => setPage('admin')} className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${page === 'admin' ? 'bg-white/10 text-white' : 'text-[#f9a826] hover:text-white hover:bg-white/5'}`}>Admin</button>}
            {user ? (
              <div className="flex items-center gap-2 ml-2">
                <span className="text-xs text-[#00d4aa] font-bold px-2 py-1 rounded-full bg-[#00d4aa]/10">{profile?.stoks ?? 0} Stoks</span>
                <button onClick={() => { signOut(); setPage('landing'); }} className="px-3 py-1.5 rounded-lg text-xs font-medium border border-white/20 text-white/50 hover:text-white hover:border-white/40 transition-all">Salir</button>
              </div>
            ) : (
              <button onClick={() => setPage('auth')} className="ml-2 px-4 py-2 rounded-lg text-sm font-medium bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white hover:shadow-lg transition-all">{t('login')}</button>
            )}
          </div>
        </div>
      </nav>
      <main className="pt-16">
        {page === 'landing' && <LandingPage onNavigate={setPage} />}
        {page === 'analysis' && (user ? <AnalysisPage /> : <AuthPage onSuccess={() => setPage('analysis')} />)}
        {page === 'guide' && <GuidePage />}
        {page === 'business' && <BusinessModelPage />}
        {page === 'auth' && <AuthPage onSuccess={() => setPage('analysis')} />}
        {page === 'admin' && profile?.role === 'admin' && <AdminPage />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <LangProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </LangProvider>
  );
}
