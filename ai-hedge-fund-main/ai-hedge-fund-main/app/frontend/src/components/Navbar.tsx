import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { TrendingUp, LayoutDashboard, LogOut, LogIn, UserPlus, Menu, X, Wallet } from 'lucide-react';
import { useState } from 'react';

export default function Navbar() {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  return (
    <nav className="border-b border-white/10 bg-black/50 backdrop-blur-xl sticky top-0 z-[100]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20 items-center">
          <div className="flex items-center">
            <Link to="/" className="flex items-center gap-2 group">
              <div className="p-2 bg-gradient-to-br from-[#667eea] to-[#00d4aa] rounded-lg group-hover:scale-110 transition-all">
                <TrendingUp className="h-6 w-6 text-white" />
              </div>
              <span className="text-2xl font-black italic tracking-tighter text-white">PREDISTOX</span>
            </Link>
          </div>

          {/* Desktop menu */}
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/" className="text-white/70 hover:text-white font-bold text-sm transition-colors">Inicio</Link>
            <Link to="/guide" className="text-white/70 hover:text-white font-bold text-sm transition-colors">Academia</Link>
            {user ? (
              <>
                <Link to="/analyze" className="text-white/70 hover:text-white font-bold uppercase tracking-widest text-xs transition-all">Analizar</Link>
                <Link to="/dashboard" className="text-white/70 hover:text-white font-bold uppercase tracking-widest text-xs transition-all">Dashboard</Link>
                <div className="flex items-center gap-4 pl-4 border-l border-white/10">
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#00d4aa]/10 border border-[#00d4aa]/20">
                    <Wallet size={14} className="text-[#00d4aa]" />
                    <span className="text-xs font-black text-[#00d4aa]">{profile?.stoks ?? 0} STOKS</span>
                  </div>
                  <button onClick={handleSignOut} className="p-2 text-white/40 hover:text-[#ff4757] transition-all">
                    <LogOut size={20} />
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="text-white font-bold uppercase tracking-widest text-xs">Iniciar Sesión</Link>
                <Link to="/register" className="px-6 py-2.5 bg-white text-black rounded-full font-bold text-xs uppercase tracking-widest hover:bg-white/90 transition-all">Empezar</Link>
              </>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center">
            <button onClick={() => setIsOpen(!isOpen)} className="text-white p-2">
              {isOpen ? <X size={28} /> : <Menu size={28} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {isOpen && (
        <div className="md:hidden bg-[#0f0f1e] border-b border-white/10 animate-in slide-in-from-top-4 duration-200">
          <div className="px-4 pt-4 pb-6 space-y-4">
            {user ? (
              <>
                <Link to="/analyze" onClick={() => setIsOpen(false)} className="block text-lg font-bold text-white px-4 py-2">Analizar</Link>
                <Link to="/dashboard" onClick={() => setIsOpen(false)} className="block text-lg font-bold text-white px-4 py-2">Dashboard</Link>
                <div className="pt-4 mt-4 border-t border-white/5">
                  <button onClick={handleSignOut} className="flex items-center gap-2 text-[#ff4757] font-bold px-4 py-2">
                    <LogOut size={20} /> Cerrar Sesión
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setIsOpen(false)} className="block text-lg font-bold text-white px-4 py-2">Iniciar Sesión</Link>
                <Link to="/register" onClick={() => setIsOpen(false)} className="block text-lg font-bold text-white px-4 py-2">Empezar</Link>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}
