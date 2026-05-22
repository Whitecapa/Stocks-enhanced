import { Link } from 'react-router-dom';
import { TrendingUp, Shield, BarChart3, PieChart, Target, Zap, Globe, Users } from 'lucide-react';

export default function HomePage() {
  return (
    <div className="min-h-screen text-white overflow-hidden">
      {/* Efectos de fondo */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[600px] bg-gradient-to-b from-[#667eea]/20 to-transparent blur-3xl pointer-events-none" />

      {/* Hero Section */}
      <div className="relative pt-24 pb-20 px-4">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 mb-8 animate-in fade-in slide-in-from-top-4 duration-700">
            <Zap size={14} className="text-[#00d4aa]" />
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-white/60">Impulsado por Inteligencia Artificial de Élite</span>
          </div>
          
          <h1 className="text-5xl sm:text-8xl font-black italic tracking-tighter mb-8 animate-in fade-in slide-in-from-bottom-4 duration-700 delay-100">
            PREDISTOX <span className="text-[#00d4aa]">AI</span>
          </h1>
          
          <p className="text-xl sm:text-2xl text-white/50 max-w-3xl mx-auto mb-12 font-medium leading-relaxed animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200">
            El fondo de inversión algorítmico que utiliza un consenso de estrategas expertos para predecir el futuro del mercado.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300">
            <Link to="/register" className="w-full sm:w-auto px-10 py-5 bg-gradient-to-r from-[#667eea] to-[#764ba2] rounded-2xl font-black text-lg uppercase italic tracking-tighter hover:scale-105 active:scale-95 transition-all shadow-2xl shadow-[#667eea]/20">
              Empezar Ahora
            </Link>
            <Link to="/analyze" className="w-full sm:w-auto px-10 py-5 bg-white/5 border border-white/10 rounded-2xl font-black text-lg uppercase italic tracking-tighter hover:bg-white/10 transition-all">
              Ver Terminal
            </Link>
          </div>
        </div>
      </div>

      {/* Grid de Características */}
      <div className="relative py-20 px-4 bg-black/50">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { 
                icon: <Users className="text-[#667eea]" size={32} />, 
                title: 'Consenso de Expertos', 
                desc: 'Simulamos las estrategias de leyendas como Warren Buffett y Jim Simons para cada análisis.' 
              },
              { 
                icon: <Target className="text-[#00d4aa]" size={32} />, 
                title: 'Precisión Predictiva', 
                desc: 'Modelos de Deep Learning entrenados con décadas de datos históricos y sentimiento en tiempo real.' 
              },
              { 
                icon: <Shield className="text-[#f9a826]" size={32} />, 
                title: 'Gestión de Riesgo', 
                desc: 'Nuestros algoritmos no solo buscan retornos, priorizan la preservación de capital en mercados volátiles.' 
              }
            ].map((f, i) => (
              <div key={i} className="p-8 rounded-3xl bg-white/[0.02] border border-white/5 hover:border-white/20 transition-all group">
                <div className="mb-6 p-4 bg-white/5 rounded-2xl inline-block group-hover:scale-110 transition-all">
                  {f.icon}
                </div>
                <h3 className="text-xl font-black italic uppercase tracking-tighter mb-3">{f.title}</h3>
                <p className="text-white/40 leading-relaxed font-medium">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Footer simple */}
      <footer className="py-12 border-t border-white/10 text-center">
        <p className="text-xs font-black uppercase tracking-[0.5em] text-white/20 italic">
          Predistox AI · El Futuro de la Inversión · 2026
        </p>
      </footer>
    </div>
  );
}
