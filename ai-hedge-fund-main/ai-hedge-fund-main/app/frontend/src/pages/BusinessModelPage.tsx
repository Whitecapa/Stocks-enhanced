import { useLang } from '../i18n';

export default function BusinessModelPage() {
  const { t } = useLang();
  const tiers = [
    { name: t('biz_free'), price: '$0', period: t('biz_forever'), hl: false, features: [t('biz_f1'), t('biz_f2'), t('biz_f3'), t('biz_f4'), t('biz_f5')], cta: t('biz_cta_free') },
    { name: t('biz_pro'), price: '$14.99', period: t('biz_month'), hl: true, features: [t('biz_p1'), t('biz_p2'), t('biz_p3'), t('biz_p4'), t('biz_p5'), t('biz_p6'), t('biz_p7')], cta: t('biz_cta_pro') },
    { name: t('biz_ent'), price: '$49.99', period: t('biz_month'), hl: false, features: [t('biz_e1'), t('biz_e2'), t('biz_e3'), t('biz_e4'), t('biz_e5'), t('biz_e6'), t('biz_e7')], cta: t('biz_cta_ent') },
  ];
  const packs = [{ stoks: 5, price: '$1.99' }, { stoks: 20, price: '$5.99' }, { stoks: 50, price: '$11.99' }];
  const advantages = [
    { icon: '🤖', t: t('biz_a1_t'), d: t('biz_a1_d') }, { icon: '📊', t: t('biz_a2_t'), d: t('biz_a2_d') },
    { icon: '🌍', t: t('biz_a3_t'), d: t('biz_a3_d') }, { icon: '💰', t: t('biz_a4_t'), d: t('biz_a4_d') },
  ];
  return (
    <div className="min-h-screen px-4 py-12">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h1 className="text-3xl sm:text-4xl font-bold mb-3"><span className="bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent">{t('biz_title')}</span></h1>
          <p className="text-[#8888a8] max-w-xl mx-auto">{t('biz_desc')}</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6 mb-16">
          {tiers.map(tier => (
            <div key={tier.name} className={`relative rounded-2xl p-8 border transition-all ${tier.hl ? 'bg-gradient-to-b from-[#667eea]/10 to-[#764ba2]/5 border-[#667eea]/30 scale-[1.02]' : 'bg-white/[0.03] border-white/10'}`}>
              {tier.hl && <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-[#667eea] to-[#764ba2] text-xs font-bold text-white">{t('biz_rec')}</div>}
              <h3 className="text-xl font-bold text-white mb-2">{tier.name}</h3>
              <div className="mb-6"><span className="text-4xl font-black text-white">{tier.price}</span><span className="text-[#8888a8] text-sm"> {tier.period}</span></div>
              <ul className="space-y-3 mb-8">{tier.features.map(f => <li key={f} className="flex items-center gap-2 text-sm text-[#8888a8]"><span className="text-[#00d4aa]">✓</span>{f}</li>)}</ul>
              <button className={`w-full py-3 rounded-xl font-semibold transition-all ${tier.hl ? 'bg-gradient-to-r from-[#667eea] to-[#764ba2] text-white' : 'bg-white/5 border border-white/10 text-[#8888a8] hover:text-white'}`}>{tier.cta}</button>
            </div>
          ))}
        </div>
        <div className="mb-16">
          <h2 className="text-2xl font-bold text-white text-center mb-8">{t('biz_buy_title')}</h2>
          <p className="text-center text-[#8888a8] mb-8">{t('biz_buy_desc')}</p>
          <div className="grid sm:grid-cols-3 gap-4 max-w-2xl mx-auto">
            {packs.map(p => (
              <div key={p.stoks} className="p-6 rounded-2xl bg-white/[0.03] border border-white/10 text-center hover:border-[#00d4aa]/30 transition-all">
                <p className="text-3xl font-black text-[#00d4aa] mb-1">{p.stoks}</p>
                <p className="text-xs text-[#8888a8] mb-3">Stoks</p>
                <p className="text-lg font-bold text-white mb-4">{p.price}</p>
                <button className="w-full py-2 rounded-lg bg-[#00d4aa]/10 border border-[#00d4aa]/20 text-[#00d4aa] text-sm font-medium hover:bg-[#00d4aa]/20 transition-all">Buy</button>
              </div>
            ))}
          </div>
        </div>
        <div className="mb-16">
          <h2 className="text-2xl font-bold text-white text-center mb-10">{t('biz_adv')}</h2>
          <div className="grid sm:grid-cols-2 gap-6">
            {advantages.map(a => (
              <div key={a.t} className="flex gap-4 p-6 rounded-2xl bg-white/[0.03] border border-white/10">
                <span className="text-3xl">{a.icon}</span>
                <div><h3 className="text-white font-bold mb-1">{a.t}</h3><p className="text-sm text-[#8888a8]">{a.d}</p></div>
              </div>
            ))}
          </div>
        </div>
        <footer className="text-center py-8 border-t border-white/10"><p className="text-xs text-[#8888a8]/60">Predistox © 2026 — {t('biz_footer')}</p></footer>
      </div>
    </div>
  );
}
