import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../lib/auth';

interface Profile { id: string; email: string; role: string; stoks: number; plan: string; created_at: string; }
interface ApiLog { id: string; created_at: string; model: string; tokens_input: number; tokens_output: number; cache_hit: boolean; winner_model: string; ticker: string; user_id: string; }

// ── Real API Capacity Constants ──
const GROQ_TPD = 100_000; // tokens/day
const CEREBRAS_TPD = 1_000_000; // 1M tokens/day free
const SAMBANOVA_TPD = 2_000_000; // generous free tier
const AVG_TOKENS_PER_ANALYSIS = 6_000; // ~3K in + ~3K out
const GROQ_DAILY_ANALYSES = Math.floor(GROQ_TPD / AVG_TOKENS_PER_ANALYSIS); // ~16
const CEREBRAS_DAILY_ANALYSES = Math.floor(CEREBRAS_TPD / AVG_TOKENS_PER_ANALYSIS); // ~166
const SAMBANOVA_DAILY_ANALYSES = Math.floor(SAMBANOVA_TPD / AVG_TOKENS_PER_ANALYSIS); // ~333
const TOTAL_DAILY = GROQ_DAILY_ANALYSES + CEREBRAS_DAILY_ANALYSES + SAMBANOVA_DAILY_ANALYSES; // ~515
const TOTAL_MONTHLY = TOTAL_DAILY * 30; // ~15,450

export default function AdminPage() {
  const { profile, user } = useAuth();
  const [users, setUsers] = useState<Profile[]>([]);
  const [apiLogs, setApiLogs] = useState<ApiLog[]>([]);
  const [tab, setTab] = useState<'budget' | 'api' | 'stoks'>('budget');
  const [stokInput, setStokInput] = useState<Record<string, string>>({});
  const [stokReason, setStokReason] = useState<Record<string, string>>({});

  useEffect(() => {
    if (profile?.role !== 'admin') return;
    supabase.from('profiles').select('*').order('created_at', { ascending: false }).then(({ data }) => setUsers(data || []));
    supabase.from('api_logs').select('*').order('created_at', { ascending: false }).limit(100).then(({ data }) => setApiLogs(data || []));
  }, [profile]);

  // ── Stats Computation ──
  const thisMonth = new Date(); thisMonth.setDate(1); thisMonth.setHours(0, 0, 0, 0);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const monthLogs = apiLogs.filter(l => new Date(l.created_at) >= thisMonth);
  const todayLogs = apiLogs.filter(l => new Date(l.created_at) >= today);
  const totalIn = monthLogs.reduce((s, l) => s + (l.tokens_input || 0), 0);
  const totalOut = monthLogs.reduce((s, l) => s + (l.tokens_output || 0), 0);
  const groqCalls = monthLogs.filter(l => l.model === 'groq').length;
  const cerebrasCalls = monthLogs.filter(l => l.model === 'cerebras').length;
  const sambanovaCalls = monthLogs.filter(l => l.model === 'sambanova').length;
  const cacheCalls = monthLogs.filter(l => l.cache_hit).length;
  const tc = monthLogs.length || 1;
  const todayGroq = todayLogs.filter(l => l.model === 'groq').length;
  const todayCerebras = todayLogs.filter(l => l.model === 'cerebras').length;
  const todaySamba = todayLogs.filter(l => l.model === 'sambanova').length;
  const totalStoksAssigned = users.reduce((s, u) => s + u.stoks, 0);
  const remainingCapacity = TOTAL_MONTHLY - monthLogs.length;

  // ── Stok Adjustment ──
  const adjustStoks = async (uid: string) => {
    const amount = parseInt(stokInput[uid] || '0');
    if (!amount) return;
    const targetUser = users.find(u => u.id === uid);
    if (!targetUser) return;
    const newStoks = Math.max(0, targetUser.stoks + amount);
    await supabase.from('profiles').update({ stoks: newStoks }).eq('id', uid);
    await supabase.from('stok_transactions').insert({ admin_id: user?.id, user_id: uid, amount, reason: stokReason[uid] || 'Ajuste admin' });
    setUsers(users.map(u => u.id === uid ? { ...u, stoks: newStoks } : u));
    setStokInput({ ...stokInput, [uid]: '' });
    setStokReason({ ...stokReason, [uid]: '' });
  };

  if (profile?.role !== 'admin') return <div className="min-h-screen flex items-center justify-center text-[#ff4757]">Acceso Denegado</div>;

  return (
    <div className="min-h-screen px-4 py-12">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-bold mb-8"><span className="bg-gradient-to-r from-[#f9a826] to-[#ff4757] bg-clip-text text-transparent">Panel de Administración</span></h1>
        <div className="flex gap-2 mb-6 flex-wrap">
          {(['budget', 'api', 'stoks'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t ? 'bg-white/10 text-white' : 'text-[#8888a8] hover:text-white'}`}>
              {t === 'budget' ? '📊 Presupuesto Real' : t === 'api' ? '⚡ Uso de API' : '🪙 Gestión Stoks'}
            </button>
          ))}
        </div>

        {/* ═══ BUDGET TAB ═══ */}
        {tab === 'budget' && (
          <div className="space-y-8">
            <div className="p-8 rounded-2xl bg-gradient-to-br from-[#667eea]/10 to-[#764ba2]/10 border border-[#667eea]/20">
              <h2 className="text-xl font-black uppercase mb-6">Capacidad Real del Sistema</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                <div className="p-5 rounded-xl bg-white/5 border border-white/10 text-center">
                  <p className="text-[9px] text-white/30 uppercase font-black mb-1">Diario Total</p>
                  <p className="text-3xl font-black text-[#00d4aa]">{TOTAL_DAILY.toLocaleString()}</p>
                  <p className="text-[8px] text-white/20">análisis/día</p>
                </div>
                <div className="p-5 rounded-xl bg-white/5 border border-white/10 text-center">
                  <p className="text-[9px] text-white/30 uppercase font-black mb-1">Mensual Total</p>
                  <p className="text-3xl font-black text-[#667eea]">{TOTAL_MONTHLY.toLocaleString()}</p>
                  <p className="text-[8px] text-white/20">análisis/mes</p>
                </div>
                <div className="p-5 rounded-xl bg-white/5 border border-white/10 text-center">
                  <p className="text-[9px] text-white/30 uppercase font-black mb-1">Usados Este Mes</p>
                  <p className="text-3xl font-black text-[#f9a826]">{monthLogs.length}</p>
                  <p className="text-[8px] text-white/20">{((monthLogs.length / TOTAL_MONTHLY) * 100).toFixed(1)}% usado</p>
                </div>
                <div className="p-5 rounded-xl bg-white/5 border border-white/10 text-center">
                  <p className="text-[9px] text-white/30 uppercase font-black mb-1">Capacidad Restante</p>
                  <p className="text-3xl font-black">{remainingCapacity.toLocaleString()}</p>
                  <p className="text-[8px] text-white/20">análisis disponibles</p>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-5 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-xs font-black text-white/40 mb-3">GROQ (Llama 3.3)</p>
                  <div className="flex justify-between text-xs mb-1"><span className="text-white/30">Capacidad diaria</span><span className="font-bold">{GROQ_DAILY_ANALYSES} análisis</span></div>
                  <div className="flex justify-between text-xs mb-1"><span className="text-white/30">Usados hoy</span><span className="font-bold text-[#f9a826]">{todayGroq}</span></div>
                  <div className="w-full bg-white/5 rounded-full h-2 mt-3"><div className="bg-[#f9a826] h-2 rounded-full" style={{ width: `${Math.min(100, (todayGroq / GROQ_DAILY_ANALYSES) * 100)}%` }} /></div>
                </div>
                <div className="p-5 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-xs font-black text-white/40 mb-3">CEREBRAS (Llama 3.1)</p>
                  <div className="flex justify-between text-xs mb-1"><span className="text-white/30">Capacidad diaria</span><span className="font-bold">{CEREBRAS_DAILY_ANALYSES} análisis</span></div>
                  <div className="flex justify-between text-xs mb-1"><span className="text-white/30">Usados hoy</span><span className="font-bold text-[#ff4757]">{todayCerebras}</span></div>
                  <div className="w-full bg-white/5 rounded-full h-2 mt-3"><div className="bg-[#ff4757] h-2 rounded-full" style={{ width: `${Math.min(100, (todayCerebras / CEREBRAS_DAILY_ANALYSES) * 100)}%` }} /></div>
                </div>
                <div className="p-5 rounded-xl bg-white/5 border border-white/10">
                  <p className="text-xs font-black text-white/40 mb-3">SAMBANOVA (Llama 3.1)</p>
                  <div className="flex justify-between text-xs mb-1"><span className="text-white/30">Capacidad diaria</span><span className="font-bold">{SAMBANOVA_DAILY_ANALYSES} análisis</span></div>
                  <div className="flex justify-between text-xs mb-1"><span className="text-white/30">Usados hoy</span><span className="font-bold text-[#667eea]">{todaySamba}</span></div>
                  <div className="w-full bg-white/5 rounded-full h-2 mt-3"><div className="bg-[#667eea] h-2 rounded-full" style={{ width: `${Math.min(100, (todaySamba / SAMBANOVA_DAILY_ANALYSES) * 100)}%` }} /></div>
                </div>
              </div>
            </div>
            <div className="p-6 rounded-2xl bg-[#f9a826]/10 border border-[#f9a826]/20">
              <h3 className="text-sm font-black uppercase mb-3 text-[#f9a826]">💡 Recomendación de Stoks</h3>
              <p className="text-xs text-white/60 leading-relaxed">Con <strong>{TOTAL_MONTHLY.toLocaleString()}</strong> análisis/mes disponibles y <strong>{users.length}</strong> usuarios registrados, puedes asignar hasta <strong>{users.length > 0 ? Math.floor(TOTAL_MONTHLY / users.length).toLocaleString() : '—'}</strong> Stoks/usuario/mes de forma segura. Stoks totales asignados actualmente: <strong className="text-[#00d4aa]">{totalStoksAssigned}</strong>.</p>
            </div>
          </div>
        )}

        {/* ═══ API USAGE TAB ═══ */}
        {tab === 'api' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10">
                <p className="text-[10px] text-white/30 uppercase font-black mb-1">Tokens Entrada</p>
                <p className="text-2xl font-black">{totalIn.toLocaleString()}</p>
              </div>
              <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10">
                <p className="text-[10px] text-white/30 uppercase font-black mb-1">Tokens Salida</p>
                <p className="text-2xl font-black">{totalOut.toLocaleString()}</p>
              </div>
              <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10">
                <p className="text-[10px] text-white/30 uppercase font-black mb-1">Costo Estimado</p>
                <p className="text-2xl font-black text-[#00d4aa]">$0.00</p>
                <p className="text-[8px] text-white/20">Todo gratis (free tier)</p>
              </div>
              <div className="p-6 rounded-2xl bg-white/[0.03] border border-white/10">
                <p className="text-[10px] text-white/30 uppercase font-black mb-1">Distribución</p>
                <p className="text-xs mt-1">Groq: <span className="text-[#f9a826] font-bold">{((groqCalls / tc) * 100).toFixed(0)}%</span></p>
                <p className="text-xs">Cerebras: <span className="text-[#ff4757] font-bold">{((cerebrasCalls / tc) * 100).toFixed(0)}%</span></p>
                <p className="text-xs">SambaNova: <span className="text-[#667eea] font-bold">{((sambanovaCalls / tc) * 100).toFixed(0)}%</span></p>
                <p className="text-xs">Caché: <span className="text-[#00d4aa] font-bold">{((cacheCalls / tc) * 100).toFixed(0)}%</span></p>
              </div>
            </div>
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className="border-b border-white/10 text-left">
                  <th className="p-3 text-[#8888a8]">Fecha</th><th className="p-3 text-[#8888a8]">Ticker</th>
                  <th className="p-3 text-[#8888a8]">Modelo</th><th className="p-3 text-[#8888a8]">Tokens In</th><th className="p-3 text-[#8888a8]">Out</th><th className="p-3 text-[#8888a8]">Caché</th>
                </tr></thead>
                <tbody>
                  {apiLogs.slice(0, 20).map(l => (
                    <tr key={l.id} className="border-b border-white/5">
                      <td className="p-3 text-white/40">{new Date(l.created_at).toLocaleString('es-ES')}</td>
                      <td className="p-3 text-white font-bold">{l.ticker}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold 
                          ${l.model === 'groq' ? 'bg-[#f9a826]/20 text-[#f9a826]' 
                          : l.model === 'cerebras' ? 'bg-[#ff4757]/20 text-[#ff4757]' 
                          : l.model === 'sambanova' ? 'bg-[#667eea]/20 text-[#667eea]'
                          : 'bg-[#00d4aa]/20 text-[#00d4aa]'}`}>
                          {l.model}
                        </span>
                      </td>
                      <td className="p-3 text-white/60">{l.tokens_input}</td>
                      <td className="p-3 text-white/60">{l.tokens_output}</td>
                      <td className="p-3">{l.cache_hit ? '✅' : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ═══ STOKS MANAGEMENT TAB ═══ */}
        {tab === 'stoks' && (
          <div className="space-y-6">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-xs text-white/40">
              1 Stok = 1 Análisis de IA. Capacidad mensual: <strong className="text-white">{TOTAL_MONTHLY.toLocaleString()}</strong>. Asignados: <strong className="text-[#00d4aa]">{totalStoksAssigned}</strong>. Usa valores negativos para restar.
            </div>
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-white/10 text-left">
                  <th className="p-4 text-[#8888a8]">Email</th><th className="p-4 text-[#8888a8]">Stoks</th>
                  <th className="p-4 text-[#8888a8]">Ajuste</th><th className="p-4 text-[#8888a8]">Razón</th><th className="p-4 text-[#8888a8]"></th>
                </tr></thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id} className="border-b border-white/5">
                      <td className="p-4 text-white text-xs">{u.email}</td>
                      <td className="p-4 text-[#00d4aa] font-bold">{u.stoks}</td>
                      <td className="p-4"><input type="number" value={stokInput[u.id] || ''} onChange={e => setStokInput({ ...stokInput, [u.id]: e.target.value })} placeholder="±" className="w-20 px-2 py-1 rounded bg-white/5 border border-white/10 text-white text-xs" /></td>
                      <td className="p-4"><input type="text" value={stokReason[u.id] || ''} onChange={e => setStokReason({ ...stokReason, [u.id]: e.target.value })} placeholder="Razón..." className="w-full px-2 py-1 rounded bg-white/5 border border-white/10 text-white text-xs" /></td>
                      <td className="p-4"><button onClick={() => adjustStoks(u.id)} className="text-xs px-3 py-1 rounded bg-[#667eea]/20 text-[#667eea] hover:bg-[#667eea]/30 font-bold">Aplicar</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
