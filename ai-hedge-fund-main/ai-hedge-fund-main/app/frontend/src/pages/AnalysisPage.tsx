import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from '../lib/auth';
import { analyzeStock, searchTicker, fetchTickerNews, fetchCurrentPrice, getNewsSentiment, predictDate, AnalysisResult } from '../lib/analyze';
import { supabase } from '../lib/supabase';
import TradingViewChart from '../components/TradingViewChart';
import { Search, Loader2, ShieldAlert, Zap, Newspaper, Calculator, ExternalLink, CalendarDays } from 'lucide-react';

declare const Chart: any;
declare const flatpickr: any;

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3600000);
  if (h < 1) return `hace ${Math.max(1, Math.floor(diff / 60000))} min`;
  if (h < 24) return `hace ${h}h`;
  return `hace ${Math.floor(h / 24)}d`;
}

export default function AnalysisPage() {
  const { user, profile, refreshProfile } = useAuth();
  const [query, setQuery] = useState('');
  const [ticker, setTicker] = useState('TSLA');
  const [selectedName, setSelectedName] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [realNews, setRealNews] = useState<any[]>([]);
  const [newsSentiments, setNewsSentiments] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'basic' | 'advanced'>('basic');
  const [simAmount, setSimAmount] = useState<100 | 1000>(1000);
  const [datePred, setDatePred] = useState<any>(null);
  const [datePredLoading, setDatePredLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstance = useRef<any>(null);
  const fpRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const h = (e: MouseEvent) => { if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setShowSuggestions(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  // Debounced search — 150ms, never triggers analysis
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (query.length < 1) { setSuggestions([]); setShowSuggestions(false); return; }
      const results = await searchTicker(query);
      setSuggestions(results);
      setShowSuggestions(results.length > 0);
    }, 150);
    return () => clearTimeout(timer);
  }, [query]);

  // Clicking suggestion ONLY populates — no analysis
  const selectStock = (s: any) => {
    setQuery(s.symbol);
    setSelectedName(s.name);
    setShowSuggestions(false);
  };

  const [loadingStep, setLoadingStep] = useState<string>('');

  const handleAnalyze = async () => {
    const sym = (query || ticker).trim().toUpperCase();
    if (!sym) return;
    if (!profile || profile.stoks < 1) { setError('Sin Stoks suficientes para realizar este análisis.'); return; }
    setError(null); setLoading(true); setResult(null); setRealNews([]); setNewsSentiments([]); setDatePred(null);

    try {
      setLoadingStep('Obteniendo precio en tiempo real...');
      // Deduct stok optimistically
      await supabase.from('profiles').update({ stoks: profile.stoks - 1 }).eq('id', user!.id);

      setLoadingStep('Comité de IA analizando en paralelo...');
      const [data, news] = await Promise.all([
        analyzeStock({ ticker: sym, name: selectedName || sym, userId: user?.id }),
        fetchTickerNews(sym, selectedName || undefined),
      ]);

      // Only NOW update TradingView chart — after successful analysis
      setTicker(sym);
      setResult(data);
      setRealNews(news);
      refreshProfile();

      // Sentiment badges (non-blocking, no stok cost)
      if (news.length > 0) {
        getNewsSentiment(sym, news.map((n: any) => n.title)).then(s => setNewsSentiments(s));
      }
    } catch (e: any) {
      // Refund stok on failure
      await supabase.from('profiles').update({ stoks: profile.stoks }).eq('id', user!.id);
      setError(e.message);
      refreshProfile();
    } finally {
      setLoading(false);
      setLoadingStep('');
    }
  };


  // Chart.js projection chart
  const buildChart = useCallback(() => {
    if (!chartRef.current || !result) return;
    if (chartInstance.current) chartInstance.current.destroy();
    const price = result.current_price;
    const bullPct = result.basic.simulator.bull_return_pct || 20;
    const bearPct = result.basic.simulator.bear_return_pct || -15;
    const now = new Date();
    const labels = ['Hoy', '1 Mes', '3 Meses', '6 Meses', '12 Meses'];
    const dates = [0, 1, 3, 6, 12].map(m => { const d = new Date(now); d.setMonth(d.getMonth() + m); return d.toLocaleDateString('es-ES', { month: 'short', year: '2-digit' }); });
    const bullData = [0, 1, 3, 6, 12].map(m => +(price * (1 + (bullPct / 100) * (m / 12))).toFixed(2));
    const bearData = [0, 1, 3, 6, 12].map(m => +(price * (1 + (bearPct / 100) * (m / 12))).toFixed(2));

    chartInstance.current = new Chart(chartRef.current, {
      type: 'line',
      data: {
        labels: dates,
        datasets: [
          { label: 'Escenario Optimista', data: bullData, borderColor: '#00d4aa', backgroundColor: 'rgba(0,212,170,0.1)', fill: true, tension: 0.3, pointRadius: 5, pointBackgroundColor: '#00d4aa' },
          { label: 'Escenario Pesimista', data: bearData, borderColor: '#ff4757', backgroundColor: 'rgba(255,71,87,0.1)', fill: true, tension: 0.3, pointRadius: 5, pointBackgroundColor: '#ff4757' },
        ],
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          tooltip: { callbacks: { label: (ctx: any) => `${ctx.dataset.label}: $${ctx.parsed.y.toFixed(2)}` } },
          legend: { display: false },
        },
        scales: {
          x: { ticks: { color: '#666' }, grid: { color: 'rgba(255,255,255,0.05)' } },
          y: { ticks: { color: '#666', callback: (v: number) => `$${v}` }, grid: { color: 'rgba(255,255,255,0.05)' } },
        },
      },
    });
  }, [result, simAmount]);

  useEffect(() => { buildChart(); }, [buildChart]);

  // Flatpickr date picker
  useEffect(() => {
    if (!fpRef.current || !result) return;
    const maxDate = new Date(); maxDate.setFullYear(maxDate.getFullYear() + 1);
    flatpickr(fpRef.current, {
      locale: 'es', dateFormat: 'Y-m-d', minDate: 'today', maxDate,
      theme: 'dark',
      onChange: async ([date]: Date[]) => {
        if (!date) return;
        const dateStr = date.toISOString().split('T')[0];
        setDatePredLoading(true); setDatePred(null);
        try {
          const pred = await predictDate(ticker, selectedName || ticker, result.current_price, dateStr);
          setDatePred({ ...pred, date: dateStr });
        } catch { setDatePred({ error: true }); }
        finally { setDatePredLoading(false); }
      },
    });
  }, [result, ticker]);

  const calcReturn = (pct: number) => (simAmount * (1 + pct / 100)).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  const sentimentColor = (s: string) => s === 'Positivo' ? 'bg-[#00d4aa]/20 text-[#00d4aa]' : s === 'Negativo' ? 'bg-[#ff4757]/20 text-[#ff4757]' : 'bg-white/10 text-white/50';

  return (
    <div className="min-h-screen px-4 py-8 text-white bg-[#050510]">
      <div className="max-w-7xl mx-auto">
        {/* Search bar */}
        <div className="max-w-3xl mx-auto mb-10 relative z-[100]" ref={dropdownRef}>
          <div className="relative flex items-center bg-[#131326] border border-white/10 rounded-2xl shadow-2xl focus-within:border-[#667eea] transition-all">
            <Search className="ml-6 text-white/20" size={24} />
            <input type="text" value={query} onChange={e => setQuery(e.target.value)} onFocus={() => query.length > 0 && setShowSuggestions(true)}
              placeholder="Busca un activo y luego haz clic en Analizar..."
              className="flex-1 px-4 py-5 bg-transparent text-white text-xl placeholder:text-white/10 focus:outline-none font-medium" />
            <button onClick={handleAnalyze} disabled={loading} className="m-2 px-8 py-3 bg-[#667eea] hover:bg-[#764ba2] rounded-xl font-black uppercase italic tracking-tighter transition-all disabled:opacity-50">
              {loading ? <Loader2 className="animate-spin" /> : 'Analizar'}
            </button>
          </div>
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute top-[110%] left-0 right-0 rounded-2xl bg-[#1a1a2e] border border-white/10 shadow-[0_30px_100px_rgba(0,0,0,0.9)] overflow-hidden max-h-[350px] overflow-y-auto">
              {suggestions.map((s, i) => (
                <button key={i} onClick={() => selectStock(s)} className="w-full flex items-center px-6 py-4 hover:bg-[#667eea]/20 text-left border-b border-white/5 last:border-0 gap-4">
                  <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center font-black text-white/40">{s.symbol.charAt(0)}</div>
                  <div><span className="text-lg font-black">{s.symbol}</span><br/><span className="text-xs text-white/30 italic">{s.name}</span></div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="mb-10 rounded-3xl overflow-hidden border border-white/10 shadow-2xl h-[500px]">
          <TradingViewChart symbol={ticker} />
        </div>

        {loading && (
          <div className="flex flex-col items-center justify-center py-20 bg-[#0f0f1e] rounded-[3rem] border border-white/5 animate-pulse">
            <Loader2 className="animate-spin text-[#667eea] mb-6" size={48} />
            <h3 className="text-xl font-black italic tracking-tighter uppercase text-white/50">Analizando {ticker}...</h3>
          </div>
        )}
        {error && <div className="p-6 rounded-2xl bg-[#ff4757]/10 border border-[#ff4757]/20 text-[#ff4757] text-center font-bold mb-6">{error}</div>}

        {result && !loading && (
          <div className="space-y-10">
            <div className="flex justify-center mb-4">
              <div className="bg-[#131326] p-1.5 rounded-2xl border border-white/5 flex gap-2">
                <button onClick={() => setActiveTab('basic')} className={`px-8 py-3 rounded-xl font-black uppercase italic tracking-tighter transition-all ${activeTab === 'basic' ? 'bg-[#667eea] text-white shadow-lg' : 'text-white/40 hover:text-white'}`}>Básico</button>
                <button onClick={() => setActiveTab('advanced')} className={`px-8 py-3 rounded-xl font-black uppercase italic tracking-tighter transition-all ${activeTab === 'advanced' ? 'bg-[#764ba2] text-white shadow-lg' : 'text-white/40 hover:text-white'}`}>Avanzado</button>
              </div>
            </div>

            {activeTab === 'basic' && (
              <div className="space-y-10">
                {/* Verdict */}
                <div className={`p-10 rounded-[3rem] border bg-[#0a0a1a] overflow-hidden ${result.basic.verdict.includes('COMPRA') ? 'border-[#00d4aa]/30' : 'border-[#ff4757]/30'}`}>
                  <div className="flex flex-col lg:flex-row items-center justify-between gap-10">
                    <div className="text-center lg:text-left">
                      <h2 className="text-7xl sm:text-9xl font-black italic tracking-tighter mb-2">{ticker}</h2>
                      <p className="text-xl text-[#667eea] font-bold italic mb-4">{result.basic.simple_explanation}</p>
                      <div className="flex gap-4 justify-center lg:justify-start">
                        <div className="px-6 py-4 rounded-2xl bg-white/5 border border-white/10 text-center">
                          <p className="text-[10px] text-white/20 uppercase font-black mb-1">Confianza</p>
                          <p className="text-4xl font-black">{result.basic.confidence}%</p>
                        </div>
                        <div className="px-6 py-4 rounded-2xl bg-white/5 border border-white/10 text-center">
                          <p className="text-[10px] text-white/20 uppercase font-black mb-1">Precio Actual</p>
                          <p className="text-4xl font-black text-[#00d4aa]">${result.current_price?.toFixed(2)}</p>
                        </div>
                      </div>
                    </div>
                    <div className={`px-16 py-10 rounded-[3rem] shadow-2xl ${result.basic.verdict.includes('COMPRA') ? 'bg-[#00d4aa]' : result.basic.verdict.includes('VENTA') ? 'bg-[#ff4757]' : 'bg-[#f9a826]'}`}>
                      <span className="text-5xl sm:text-7xl font-black italic tracking-tighter text-white uppercase">{result.basic.verdict}</span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-10">
                    {/* Chart.js Projection */}
                    <div className="p-8 rounded-[3rem] bg-[#0f0f1e] border border-white/5">
                      <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xl font-black italic tracking-tighter uppercase flex items-center gap-3"><Calculator className="text-[#667eea]" /> Proyección de Precio</h3>
                        <div className="flex bg-white/5 rounded-xl p-1 border border-white/10">
                          {[100, 1000].map(amt => (
                            <button key={amt} onClick={() => setSimAmount(amt as any)} className={`px-4 py-1 rounded-lg text-xs font-black transition-all ${simAmount === amt ? 'bg-[#667eea] text-white' : 'text-white/30'}`}>${amt}</button>
                          ))}
                        </div>
                      </div>
                      <div className="h-[280px]"><canvas ref={chartRef} /></div>
                      <div className="flex gap-6 mt-4 text-xs text-white/40">
                        <span className="flex items-center gap-2"><span className="w-3 h-[2px] bg-[#00d4aa] inline-block" /> Optimista: tu inversión de ${simAmount} → {calcReturn(result.basic.simulator.bull_return_pct)}</span>
                        <span className="flex items-center gap-2"><span className="w-3 h-[2px] bg-[#ff4757] inline-block" /> Pesimista: tu inversión de ${simAmount} → {calcReturn(result.basic.simulator.bear_return_pct)}</span>
                      </div>
                    </div>

                    {/* Date Prediction Calendar */}
                    <div className="p-8 rounded-[3rem] bg-[#0f0f1e] border border-white/5">
                      <h3 className="text-xl font-black italic tracking-tighter uppercase flex items-center gap-3 mb-6"><CalendarDays className="text-[#f9a826]" /> Predicción por Fecha</h3>
                      <p className="text-xs text-white/30 mb-4">Selecciona una fecha futura para obtener una estimación de precio. No consume crédito.</p>
                      <input ref={fpRef} placeholder="Seleccionar fecha..." readOnly className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white cursor-pointer focus:outline-none focus:border-[#667eea]" />
                      {datePredLoading && <div className="mt-4 flex items-center gap-2 text-white/40"><Loader2 className="animate-spin" size={16} /> Calculando...</div>}
                      {datePred && !datePred.error && (
                        <div className="mt-4 p-6 rounded-2xl bg-[#667eea]/10 border border-[#667eea]/20">
                          <div className="flex justify-between mb-2">
                            <span className="text-xs text-white/40 font-bold">{datePred.date}</span>
                            <span className="text-xs font-black text-[#667eea]">{datePred.confidence}% confianza</span>
                          </div>
                          <p className="text-2xl font-black">{datePred.min_price} — {datePred.max_price}</p>
                          <p className="text-xs text-white/40 italic mt-2">{datePred.reasoning}</p>
                        </div>
                      )}
                    </div>

                    {/* News */}
                    <div className="space-y-6">
                      <h3 className="text-xl font-black italic tracking-tighter uppercase flex items-center gap-3 text-white/40"><Newspaper /> Noticias de {ticker}</h3>
                      {realNews.length === 0 && <p className="text-white/20 italic text-sm">No se encontraron noticias recientes.</p>}
                      <div className="grid grid-cols-1 gap-4">
                        {realNews.map((news, i) => (
                          <a key={i} href={news.link} target="_blank" rel="noopener noreferrer" className="group flex rounded-2xl bg-[#0f0f1e] border border-white/5 overflow-hidden hover:border-[#667eea]/40 transition-all">
                            <div className="w-32 h-28 flex-shrink-0 overflow-hidden bg-[#1a1a2e]">
                              {news.thumbnail ? <img src={news.thumbnail} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                                : <div className="w-full h-full flex items-center justify-center text-3xl font-black text-white/10">{news.publisher?.charAt(0) || '?'}</div>}
                            </div>
                            <div className="p-5 flex-1 flex flex-col justify-between min-w-0">
                              <h4 className="text-sm font-bold leading-tight group-hover:text-[#667eea] transition-colors line-clamp-2">{news.title}</h4>
                              <div className="flex items-center gap-3 mt-2">
                                <span className="text-[10px] text-white/30 font-bold">{news.publisher}</span>
                                {news.publishedAt && <span className="text-[10px] text-white/20">{timeAgo(news.publishedAt)}</span>}
                                {newsSentiments[i] && <span className={`text-[9px] px-2 py-0.5 rounded-full font-black uppercase ${sentimentColor(newsSentiments[i])}`}>{newsSentiments[i]}</span>}
                                <ExternalLink size={10} className="text-white/20 ml-auto" />
                              </div>
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-8">
                    <div className="p-8 rounded-[3rem] bg-[#0f0f1e] border border-white/5">
                      <h3 className="text-lg font-black italic tracking-tighter uppercase mb-4 flex items-center gap-3"><ShieldAlert className="text-[#ff4757]" /> Riesgo: {result.basic.risk_traffic_light.level}</h3>
                      <p className="text-white/50 italic leading-relaxed border-l-4 border-[#ff4757] pl-4 text-sm">{result.basic.risk_traffic_light.implication}</p>
                    </div>
                    <div className="p-8 rounded-[3rem] bg-[#0f0f1e] border border-white/5">
                      <h3 className="text-lg font-black italic tracking-tighter uppercase mb-4 flex items-center gap-3"><Zap className="text-[#f9a826]" /> Tesis de Inversión</h3>
                      <p className="text-white/70 italic leading-relaxed text-sm">{result.basic.friend_thesis}</p>
                    </div>
                    <div className="p-8 rounded-[3rem] bg-gradient-to-br from-[#667eea]/10 to-[#764ba2]/10 border border-white/5">
                      <p className="text-[10px] text-white/30 font-black uppercase mb-2">Sentimiento del mercado</p>
                      <p className="text-2xl font-black">{result.basic.sentiment.score}</p>
                      <p className="text-xs text-white/40 italic mt-2">{result.basic.sentiment.main_factor}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'advanced' && (
              <div className="space-y-10">
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                  {Object.entries(result.advanced.technical_sheet || {}).map(([key, data]: [string, any], i) => (
                    <div key={i} className="p-5 rounded-2xl bg-[#0f0f1e] border border-white/5">
                      <p className="text-[9px] font-black text-white/20 uppercase mb-1">{key.replace(/_/g, ' ')}</p>
                      <p className="text-xl font-black">{data?.val || '---'}</p>
                      <p className="text-[8px] text-[#667eea] mt-1">{data?.desc}</p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="p-8 rounded-[3rem] bg-[#0f0f1e] border border-white/5">
                    <h3 className="text-lg font-black uppercase mb-6">Medias Móviles</h3>
                    <div className="grid grid-cols-3 gap-4 mb-4">
                      {['ma20','ma50','ma200'].map(k => (
                        <div key={k} className="p-3 bg-white/5 rounded-xl text-center">
                          <p className="text-[9px] text-white/30 uppercase font-black">{k.toUpperCase()}</p>
                          <p className="text-lg font-black">{result.advanced.moving_averages?.[k as keyof typeof result.advanced.moving_averages] || '---'}</p>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-white/40 italic">{result.advanced.moving_averages?.status}</p>
                    <p className="text-xs text-[#667eea] mt-2">{result.advanced.moving_averages?.crosses}</p>
                  </div>
                  <div className="p-8 rounded-[3rem] bg-[#0f0f1e] border border-white/5">
                    <h3 className="text-lg font-black uppercase mb-6">Señales de Trading</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-[#00d4aa]/10 rounded-xl border border-[#00d4aa]/20"><p className="text-[9px] text-[#00d4aa] font-black uppercase">Soporte</p><p className="text-xl font-black">{result.advanced.trade_signals?.support || '---'}</p></div>
                      <div className="p-4 bg-[#ff4757]/10 rounded-xl border border-[#ff4757]/20"><p className="text-[9px] text-[#ff4757] font-black uppercase">Resistencia</p><p className="text-xl font-black">{result.advanced.trade_signals?.resistance || '---'}</p></div>
                      <div className="p-4 bg-white/5 rounded-xl"><p className="text-[9px] text-white/30 font-black uppercase">Stop Loss</p><p className="text-xl font-black">{result.advanced.trade_signals?.stop_loss || '---'}</p></div>
                      <div className="p-4 bg-white/5 rounded-xl"><p className="text-[9px] text-white/30 font-black uppercase">Take Profit</p><p className="text-xl font-black">{result.advanced.trade_signals?.take_profit || '---'}</p></div>
                    </div>
                  </div>
                </div>
                {result.advanced.scenarios_3m?.length > 0 && (
                  <div className="p-8 rounded-[3rem] bg-[#0f0f1e] border border-white/5">
                    <h3 className="text-lg font-black uppercase mb-6">Escenarios a 3 Meses</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {result.advanced.scenarios_3m.map((sc, i) => (
                        <div key={i} className="p-5 bg-white/5 rounded-2xl border border-white/5">
                          <div className="flex justify-between mb-2"><span className="text-xs font-black text-[#667eea] uppercase">{sc.type}</span><span className="text-xs font-black">{sc.prob}</span></div>
                          <p className="text-2xl font-black mb-2">{sc.target}</p>
                          <p className="text-xs text-white/40 italic">{sc.details}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
