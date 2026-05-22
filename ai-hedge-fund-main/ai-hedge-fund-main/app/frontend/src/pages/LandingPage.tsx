import { useLang } from '../i18n';
interface Props { onNavigate: (page: any) => void; }
const agents = [
  { icon: '🧓', name: 'Value Analyst', p: 'Warren Buffett, Ben Graham', d: 'Intrinsic value', dEs: 'Valor intrínseco' },
  { icon: '🚀', name: 'Growth Analyst', p: 'Cathie Wood, Peter Lynch', d: 'Disruptive growth', dEs: 'Crecimiento disruptivo' },
  { icon: '📊', name: 'Technical Analyst', p: 'Quant Models', d: 'RSI, Bollinger, trends', dEs: 'RSI, Bollinger, tendencias' },
  { icon: '🌍', name: 'Macro Analyst', p: 'Stanley Druckenmiller', d: 'Global macro', dEs: 'Macro global' },
  { icon: '⚡', name: 'Risk Analyst', p: 'Nassim Taleb', d: 'Tail risk & antifragility', dEs: 'Riesgo de cola' },
  { icon: '📰', name: 'Sentiment Analyst', p: 'Market Intelligence', d: 'News & insider signals', dEs: 'Noticias y señales' },
  { icon: '🔥', name: 'Contrarian Analyst', p: 'Michael Burry', d: 'Short signals', dEs: 'Señales contrarian' },
  { icon: '📚', name: 'Fundamentals', p: 'Aswath Damodaran', d: 'DCF & statements', dEs: 'DCF y estados financieros' },
];
export default function LandingPage({ onNavigate }: Props) {
  const { lang, t } = useLang();
  const steps = [{ n: '01', t: t('hiw_s1_t'), d: t('hiw_s1_d') }, { n: '02', t: t('hiw_s2_t'), d: t('hiw_s2_d') }, { n: '03', t: t('hiw_s3_t'), d: t('hiw_s3_d') }];
  return (
    <div className="relative overflow-hidden">
      <section className="relative min-h-[90vh] flex items-center justify-center px-4">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#667eea]/20 rounded-full blur-[120px] animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#764ba2]/20 rounded-full blur-[120px] animate-pulse" style={{ animationDelay: '1s' }} />
        </div>
        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-8 text-sm text-[#8888a8]">
            <span className="w-2 h-2 rounded-full bg-[#00d4aa] animate-pulse" />{t('hero_badge')}
          </div>
          <h1 className="text-5xl sm:text-7xl font-black leading-tight mb-6">
            <span className="bg-gradient-to-r from-white via-white to-[#8888a8] bg-clip-text text-transparent">{t('hero_title1')}</span><br />
            <span className="bg-gradient-to-r from-[#667eea] via-[#764ba2] to-[#00d4aa] bg-clip-text text-transparent">{t('hero_title2')}</span>
          </h1>
          <p className="text-lg text-[#8888a8] max-w-2xl mx-auto mb-10 leading-relaxed">{t('hero_desc')}</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button onClick={() => onNavigate('analysis')} className="px-8 py-4 bg-gradient-to-r from-[#667eea] to-[#764ba2] rounded-xl text-white font-semibold text-lg hover:shadow-[0_0_30px_rgba(102,126,234,0.4)] transition-all hover:scale-105">{t('hero_cta')}</button>
            <button onClick={() => onNavigate('business')} className="px-8 py-4 bg-white/5 border border-white/10 rounded-xl text-[#8888a8] font-medium hover:text-white hover:bg-white/10 transition-all">{t('hero_cta2')}</button>
          </div>
        </div>
      </section>
      <section className="py-24 px-4">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-16"><span className="bg-gradient-to-r from-[#667eea] to-[#00d4aa] bg-clip-text text-transparent">{t('hiw_title')}</span></h2>
          <div className="grid md:grid-cols-3 gap-8">
            {steps.map(s => (<div key={s.n} className="p-8 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-[#667eea]/30 transition-all"><div className="text-5xl font-black text-[#667eea]/20 mb-4">{s.n}</div><h3 className="text-xl font-bold text-white mb-3">{s.t}</h3><p className="text-[#8888a8]">{s.d}</p></div>))}
          </div>
        </div>
      </section>
      <section className="py-24 px-4 bg-gradient-to-b from-transparent via-[#667eea]/5 to-transparent">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-4"><span className="bg-gradient-to-r from-[#764ba2] to-[#667eea] bg-clip-text text-transparent">{t('agents_title')}</span></h2>
          <p className="text-center text-[#8888a8] mb-16 max-w-2xl mx-auto">{t('agents_desc')}</p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {agents.map(a => (<div key={a.name} className="group p-6 rounded-2xl bg-white/[0.03] border border-white/10 hover:border-[#764ba2]/30 transition-all hover:-translate-y-1"><div className="text-4xl mb-4">{a.icon}</div><h3 className="text-lg font-bold text-white mb-1">{a.name}</h3><p className="text-xs text-[#667eea] font-medium mb-3">{a.p}</p><p className="text-sm text-[#8888a8]">{lang === 'es' ? a.dEs : a.d}</p></div>))}
          </div>
        </div>
      </section>
      <section className="py-24 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-6 text-white">{t('cta_title')}</h2>
          <p className="text-[#8888a8] text-lg mb-8">{t('cta_desc')}</p>
          <button onClick={() => onNavigate('analysis')} className="px-10 py-4 bg-gradient-to-r from-[#667eea] to-[#764ba2] rounded-xl text-white font-semibold text-lg hover:shadow-[0_0_30px_rgba(102,126,234,0.4)] transition-all hover:scale-105">{t('cta_btn')}</button>
        </div>
      </section>
      <footer className="border-t border-white/10 py-8 px-4">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2"><div className="w-6 h-6 rounded bg-gradient-to-br from-[#667eea] to-[#764ba2] flex items-center justify-center text-white font-bold text-xs">P</div><span className="text-sm text-[#8888a8]">Predistox © 2026</span></div>
          <p className="text-xs text-[#8888a8]/60">{t('footer_disclaimer')}</p>
        </div>
      </footer>
    </div>
  );
}
