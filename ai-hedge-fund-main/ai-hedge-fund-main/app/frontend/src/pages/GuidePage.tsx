import { useState } from 'react';
import { BookOpen, TrendingUp, Shield, BarChart2, Activity, Target, AlertCircle, CheckCircle2, XCircle, ChevronDown, ChevronUp } from 'lucide-react';

const INDICATORS = [
  {
    category: "Valoración Fundamental",
    icon: "💰",
    color: "#667eea",
    items: [
      {
        key: "P/E Ratio",
        full: "Price to Earnings Ratio — Precio sobre Beneficio",
        what: "Cuántos dólares pagas por cada dólar de beneficio anual que genera la empresa.",
        formula: "Precio actual ÷ Beneficio por acción (EPS) de los últimos 12 meses.",
        good: "< 15: Posiblemente infravalorado. 15–25: Valoración razonable para empresa madura.",
        bad: "> 30: Podría estar sobrevalorado (o ser una empresa de alto crecimiento donde se acepta más).",
        tip: "Compara siempre el P/E con el promedio histórico de la empresa y con su sector. Un P/E de 40 es normal en tecnología, caro en utilities.",
        example: "Si AAPL tiene P/E = 28, pagas $28 por cada $1 de beneficio. Si el sector tech promedia 32, AAPL está relativamente barato.",
      },
      {
        key: "P/B Ratio",
        full: "Price to Book Ratio — Precio sobre Valor Contable",
        what: "Cuántas veces estás pagando sobre el valor real de los activos de la empresa (edificios, maquinaria, patentes).",
        formula: "Precio actual ÷ Valor contable por acción.",
        good: "< 1: Cotiza por debajo de su valor real (posible oportunidad). 1–3: Valoración normal.",
        bad: "> 5: Estás pagando mucho sobre activos. Solo justificado si tiene activos intangibles muy valiosos.",
        tip: "Para bancos y financieras, P/B < 1 es una señal de alerta. Para tecnológicas, P/B alto es normal por el valor de la marca y software.",
        example: "Banco con P/B = 0.8 significa que podrías comprar sus activos 'en descuento'.",
      },
      {
        key: "EPS",
        full: "Earnings Per Share — Beneficio Por Acción",
        what: "Cuánto dinero ganó la empresa por cada acción que existe. Es la base de la rentabilidad.",
        formula: "Beneficio neto total ÷ Número de acciones en circulación.",
        good: "EPS creciente trimestre a trimestre: señal de salud empresarial.",
        bad: "EPS negativo: la empresa pierde dinero. EPS decreciente: deterioro del negocio.",
        tip: "El EPS ajustado (sin items especiales) es más representativo. Compara con el EPS del año anterior.",
        example: "Si TSLA gana $4.52 por acción y el año pasado ganaba $2.10, su beneficio casi se duplicó.",
      },
      {
        key: "Market Cap",
        full: "Market Capitalization — Capitalización Bursátil",
        what: "El valor total de mercado de la empresa. Es lo que costarías comprar el 100% de la empresa hoy.",
        formula: "Precio por acción × Total de acciones en circulación.",
        good: "Large-cap (>$10B): estable, menos riesgo. Mid-cap ($2B–$10B): equilibrio riesgo/retorno.",
        bad: "Micro-cap (<$300M): alta volatilidad, menor liquidez, más riesgo.",
        tip: "A mayor market cap, más difícil crecer rápido (pero más estable). Empresas pequeñas pueden multiplicar, pero también quebrar.",
        example: "Apple con $3T cap vs startup con $50M: riesgos completamente distintos.",
      },
    ],
  },
  {
    category: "Eficiencia y Rentabilidad",
    icon: "📈",
    color: "#00d4aa",
    items: [
      {
        key: "ROE",
        full: "Return on Equity — Retorno sobre Patrimonio Neto",
        what: "Qué tan eficientemente la empresa convierte el dinero de los accionistas en ganancias.",
        formula: "Beneficio neto ÷ Patrimonio neto × 100.",
        good: "> 15%: Excelente eficiencia. > 20%: Empresa de alta calidad (calificación Buffett).",
        bad: "< 10%: Ineficiencia. Negativo: la empresa destruye valor para el accionista.",
        tip: "ROE muy alto (>50%) puede indicar deuda excesiva (apalancamiento) más que eficiencia real. Revisa siempre junto al nivel de deuda.",
        example: "Microsoft con ROE = 45% genera $45 de beneficio por cada $100 de capital propio.",
      },
      {
        key: "Free Cash Flow",
        full: "Flujo de Caja Libre",
        what: "Dinero real en efectivo que genera la empresa después de pagar todas sus operaciones e inversiones. Es el 'dinero verdadero' del negocio.",
        formula: "Flujo operativo − Capex (inversiones en activos fijos).",
        good: "FCF positivo y creciente: empresa autosuficiente, puede pagar dividendos o recomprar acciones.",
        bad: "FCF negativo: gasta más de lo que genera. Aceptable en fase de crecimiento, preocupante en empresa madura.",
        tip: "El FCF es más difícil de manipular contablemente que el beneficio neto. Muchos inversores value lo prefieren como métrica principal.",
        example: "Apple generó $100B de FCF en 2023: puede recomprar acciones, pagar dividendos y hacer adquisiciones sin pedir deuda.",
      },
    ],
  },
  {
    category: "Riesgo y Volatilidad",
    icon: "🛡️",
    color: "#f9a826",
    items: [
      {
        key: "Beta",
        full: "Beta — Coeficiente de Volatilidad Sistemática",
        what: "Mide cuánto se mueve la acción en relación al mercado (S&P 500). Es el riesgo de mercado que no puedes eliminar diversificando.",
        formula: "Covarianza(Acción, Mercado) ÷ Varianza(Mercado).",
        good: "Beta = 1: se mueve igual que el mercado. Beta < 1: menos volátil (utilities, farmacéuticas).",
        bad: "Beta > 2: muy volátil. Sube más cuando el mercado sube, pero cae más fuerte en crisis.",
        tip: "Beta alto no es necesariamente malo si buscas retornos altos y toleras volatilidad. Beta bajo es ideal para perfiles conservadores.",
        example: "TSLA con Beta = 1.8 significa que si el S&P cae 10%, TSLA podría caer ~18%. Si el S&P sube 10%, TSLA sube ~18%.",
      },
      {
        key: "52W High/Low",
        full: "Máximo y Mínimo de 52 Semanas",
        what: "El precio más alto y más bajo de la acción en el último año. Define el rango de trading anual y da contexto de momentum.",
        formula: "Dato directo del mercado (lookback 252 días hábiles).",
        good: "Precio cerca del máximo 52w con fundamentos sólidos: fuerte momentum alcista.",
        bad: "Precio cerca del mínimo 52w sin mejora en fundamentos: posible caída continuada.",
        tip: "Muchos fondos usan el rompimiento del máximo 52w como señal de compra (breakout). El 50% del rango es zona de equilibrio.",
        example: "Si AAPL está a $185 con high=$199 y low=$124, está al 87% de su rango anual — momentum fuerte.",
      },
    ],
  },
  {
    category: "Análisis Técnico",
    icon: "📊",
    color: "#764ba2",
    items: [
      {
        key: "RSI",
        full: "Relative Strength Index — Índice de Fuerza Relativa",
        what: "Mide la velocidad y magnitud de los movimientos de precio. Identifica si una acción está 'sobrecomprada' o 'sobrevendida'.",
        formula: "100 − (100 ÷ (1 + (Avg Gains / Avg Losses))) en los últimos 14 períodos.",
        good: "30–70: Zona neutral saludable. < 30: Posiblemente sobrevendida (oportunidad de compra).",
        bad: "> 70: Posiblemente sobrecomprada (señal de cautela o venta parcial).",
        tip: "El RSI debe interpretarse en contexto: en tendencias alcistas fuertes puede mantenerse > 70 por semanas. Busca divergencias: precio sube pero RSI baja = debilidad oculta.",
        example: "RSI = 82 en NVDA durante el rally de IA: sobrecomprada a corto plazo, pero la tendencia se mantuvo alcista meses más.",
      },
      {
        key: "Medias Móviles",
        full: "Moving Averages — MA20, MA50, MA200",
        what: "El precio promedio de la acción en los últimos 20, 50 o 200 días. Suavizan el ruido y muestran la tendencia real.",
        formula: "Suma de precios de cierre en N días ÷ N.",
        good: "Precio > MA20 > MA50 > MA200: tendencia alcista perfecta. Golden Cross (MA50 cruza MA200 al alza): señal de compra.",
        bad: "Precio < MA200: tendencia bajista dominante. Death Cross (MA50 cruza MA200 a la baja): señal bajista.",
        tip: "La MA200 es el nivel clave de largo plazo. Hedge funds suelen comprar en correcciones a la MA200. La MA20 es para trading de corto plazo.",
        example: "Si AMZN está a $186 con MA20=$182, MA50=$175, MA200=$155 → tendencia alcista de libro de texto.",
      },
      {
        key: "MACD",
        full: "Moving Average Convergence Divergence",
        what: "Indicador de momentum que muestra la relación entre dos medias móviles exponenciales. Identifica cambios de tendencia.",
        formula: "MACD Line = EMA(12) − EMA(26). Signal Line = EMA(9) del MACD.",
        good: "MACD cruza Signal Line al alza: señal de compra. Histograma positivo y creciente: momentum alcista.",
        bad: "MACD cruza Signal Line a la baja: señal de venta. Divergencia: precio sube pero MACD baja = peligro.",
        tip: "El MACD es un indicador rezagado (lagging). Funciona mejor para confirmar tendencias ya establecidas, no para predecirlas.",
        example: "MACD alcista en SPY en enero 2023 confirmó el inicio del rally del año.",
      },
      {
        key: "Soporte y Resistencia",
        full: "Niveles de Soporte y Resistencia",
        what: "Precios donde históricamente la acción ha rebotado al alza (soporte) o ha tenido dificultad para superar (resistencia).",
        formula: "Niveles definidos por máximos/mínimos previos, medias móviles, números redondos y volumen.",
        good: "Comprar cerca del soporte con stop-loss debajo = relación riesgo/recompensa favorable.",
        bad: "Comprar cerca de resistencia sin catalizador = alta probabilidad de rechazo.",
        tip: "Cuando una resistencia se rompe con volumen, se convierte en soporte. Este principio se llama 'cambio de polaridad'.",
        example: "Si $150 fue resistencia para META durante 6 meses y lo rompe con alto volumen, $150 se convierte en soporte.",
      },
      {
        key: "Stop Loss / Take Profit",
        full: "Niveles de Gestión de Riesgo",
        what: "Precios predefinidos para cerrar una posición: stop-loss para limitar pérdidas, take-profit para asegurar ganancias.",
        formula: "Stop-loss: soporte clave − margen de seguridad (2–5%). Take-profit: resistencia próxima o ratio R/R 1:2 mínimo.",
        good: "Relación Riesgo/Recompensa (R/R) mínima de 1:2: si arriesgas $100, el objetivo es ganar $200.",
        bad: "R/R < 1:1: matemáticamente desventajoso a largo plazo aunque aciertes el 60% de las veces.",
        tip: "Un stop-loss no es una señal de debilidad, es una herramienta profesional. Los mejores traders usan stops siempre.",
        example: "Compra en $140, stop-loss en $134 (−4.3%), take-profit en $152 (+8.6%). R/R = 1:2.",
      },
    ],
  },
  {
    category: "Análisis de Sentimiento",
    icon: "🧠",
    color: "#ff4757",
    items: [
      {
        key: "Sentimiento de Mercado",
        full: "Market Sentiment — Análisis de Sentimiento",
        what: "Mide el estado emocional colectivo del mercado hacia un activo. Combina análisis de noticias, redes sociales y posicionamiento de inversores.",
        formula: "Modelo de NLP sobre titulares de noticias + volumen inusual de opciones + flujo de fondos.",
        good: "Muy Positivo: momentum alcista fuerte. Positivo: sesgo comprador.",
        bad: "Muy Negativo: miedo extremo (puede ser contrarian buy). Negativo: sesgo vendedor.",
        tip: "El sentimiento extremo es contrarian: cuando TODOS son muy positivos, el mercado suele corregir. Cuando TODOS son muy negativos, suele rebotar.",
        example: "Sentimiento Muy Negativo en el mercado en marzo 2020 fue la mejor señal de compra de la última década.",
      },
    ],
  },
  {
    category: "Proyecciones y Simulador",
    icon: "🎯",
    color: "#00d4aa",
    items: [
      {
        key: "Escenario Optimista (Bull)",
        full: "Bull Case — Escenario Alcista",
        what: "La proyección de precio si los catalizadores positivos se materializan: buenos resultados, expansión de múltiplos, macro favorable.",
        formula: "Precio actual × (1 + % retorno esperado en escenario alcista).",
        good: "Bull case > +15%: potencial atractivo si los fundamentos lo justifican.",
        bad: "Bull case exagerado (>100%) en una empresa madura = señal de análisis optimista no realista.",
        tip: "El escenario optimista asigna probabilidad del 25–35%. No es el escenario esperado, es el mejor caso posible.",
        example: "Bull case de NVDA: +80% si la demanda de chips de IA supera expectativas en los próximos 4 trimestres.",
      },
      {
        key: "Escenario Pesimista (Bear)",
        full: "Bear Case — Escenario Bajista",
        what: "La proyección si los riesgos se materializan: decepción en resultados, compresión de márgenes, regulación, recesión.",
        formula: "Precio actual × (1 + % retorno en escenario pesimista) — suele ser negativo.",
        good: "Bear case < −10% en empresa sólida es manejable si el upside alcista lo compensa.",
        bad: "Bear case de −50% o más: riesgo existencial. Requiere análisis de fortaleza del balance.",
        tip: "La relación entre bull case y bear case define si vale la pena el riesgo. Busca asimetría: mucho upside vs poco downside.",
        example: "Bear case: si la FED sube tasas más de lo esperado, sectores growth podrían caer −25%.",
      },
      {
        key: "Nivel de Confianza IA",
        full: "AI Confidence Score — Puntuación de Confianza",
        what: "Qué tan convencido está el modelo de IA de su veredicto, basado en la consistencia de señales técnicas y fundamentales.",
        formula: "Promedio ponderado de convergencia de indicadores: cuantos más apunten en la misma dirección, mayor confianza.",
        good: "> 75%: alta convergencia de señales. Veredicto confiable.",
        bad: "< 50%: señales contradictorias. Mercado incierto, mejor esperar.",
        tip: "La confianza del 100% no existe en mercados financieros. Cualquier IA que diga 100% es sospechosa.",
        example: "Confianza del 85% en COMPRA significa que 8.5 de cada 10 indicadores analizados señalan en dirección alcista.",
      },
    ],
  },
];

function IndicatorCard({ item }: { item: any }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`rounded-2xl bg-[#0f0f1e] border transition-all duration-300 ${open ? 'border-white/20' : 'border-white/5 hover:border-white/10'}`}>
      <button onClick={() => setOpen(!open)} className="w-full text-left p-6 flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-black text-white">{item.key}</h3>
          <p className="text-xs text-white/30 italic mt-0.5">{item.full}</p>
        </div>
        {open ? <ChevronUp size={18} className="text-white/30 flex-shrink-0 mt-1" /> : <ChevronDown size={18} className="text-white/30 flex-shrink-0 mt-1" />}
      </button>
      {open && (
        <div className="px-6 pb-6 space-y-4 border-t border-white/5 pt-4">
          <p className="text-sm text-white/70 leading-relaxed"><span className="text-white/40 font-bold uppercase text-[10px] block mb-1">¿Qué es?</span>{item.what}</p>
          <p className="text-sm text-white/60 leading-relaxed font-mono text-xs bg-white/5 p-3 rounded-xl"><span className="text-white/40 font-bold uppercase text-[10px] not-italic block mb-1 font-sans">Fórmula</span>{item.formula}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-[#00d4aa]/10 border border-[#00d4aa]/20">
              <div className="flex items-center gap-2 mb-2"><CheckCircle2 size={14} className="text-[#00d4aa]" /><span className="text-[10px] font-black text-[#00d4aa] uppercase">Valores Positivos</span></div>
              <p className="text-xs text-white/60 leading-relaxed">{item.good}</p>
            </div>
            <div className="p-4 rounded-xl bg-[#ff4757]/10 border border-[#ff4757]/20">
              <div className="flex items-center gap-2 mb-2"><XCircle size={14} className="text-[#ff4757]" /><span className="text-[10px] font-black text-[#ff4757] uppercase">Señales de Alerta</span></div>
              <p className="text-xs text-white/60 leading-relaxed">{item.bad}</p>
            </div>
          </div>
          <div className="p-4 rounded-xl bg-[#667eea]/10 border border-[#667eea]/20">
            <div className="flex items-center gap-2 mb-2"><AlertCircle size={14} className="text-[#667eea]" /><span className="text-[10px] font-black text-[#667eea] uppercase">Consejo Pro</span></div>
            <p className="text-xs text-white/70 leading-relaxed italic">{item.tip}</p>
          </div>
          <div className="p-4 rounded-xl bg-white/[0.03] border border-white/5">
            <span className="text-[10px] font-black text-white/30 uppercase block mb-1">Ejemplo Real</span>
            <p className="text-xs text-white/50 leading-relaxed">{item.example}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default function GuidePage() {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const filtered = activeCategory ? INDICATORS.filter(c => c.category === activeCategory) : INDICATORS;

  return (
    <div className="min-h-screen bg-[#050510] text-white px-4 py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-16">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-[#667eea] to-[#764ba2] flex items-center justify-center mx-auto mb-6 shadow-[0_0_60px_rgba(102,126,234,0.3)]">
            <BookOpen size={36} className="text-white" />
          </div>
          <h1 className="text-5xl sm:text-7xl font-black italic tracking-tighter mb-4">
            <span className="bg-gradient-to-r from-[#667eea] to-[#764ba2] bg-clip-text text-transparent">Academia</span> Predistox
          </h1>
          <p className="text-lg text-white/40 max-w-2xl mx-auto leading-relaxed">
            Cada indicador que usa la IA, explicado en lenguaje humano. Aprende a leer los números antes de invertir tu dinero.
          </p>
        </div>

        {/* Category filter */}
        <div className="flex flex-wrap gap-2 mb-10 justify-center">
          <button onClick={() => setActiveCategory(null)} className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${!activeCategory ? 'bg-[#667eea] text-white' : 'bg-white/5 text-white/40 hover:text-white'}`}>Todos</button>
          {INDICATORS.map(c => (
            <button key={c.category} onClick={() => setActiveCategory(activeCategory === c.category ? null : c.category)} className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${activeCategory === c.category ? 'text-white' : 'bg-white/5 text-white/40 hover:text-white'}`} style={activeCategory === c.category ? { backgroundColor: c.color } : {}}>
              {c.icon} {c.category}
            </button>
          ))}
        </div>

        <div className="space-y-12">
          {filtered.map(cat => (
            <div key={cat.category}>
              <div className="flex items-center gap-3 mb-6">
                <span className="text-3xl">{cat.icon}</span>
                <h2 className="text-2xl font-black italic tracking-tighter" style={{ color: cat.color }}>{cat.category}</h2>
                <div className="flex-1 h-px" style={{ background: `${cat.color}30` }} />
              </div>
              <div className="space-y-3">
                {cat.items.map(item => <IndicatorCard key={item.key} item={item} />)}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-16 p-8 rounded-[3rem] bg-gradient-to-br from-[#667eea]/10 to-[#764ba2]/10 border border-[#667eea]/20 text-center">
          <h3 className="text-2xl font-black italic tracking-tighter mb-3">La Regla de Oro</h3>
          <p className="text-white/60 leading-relaxed max-w-2xl mx-auto">Ningún indicador funciona solo. La magia está en la <strong className="text-white">convergencia</strong>: cuando el RSI, las medias móviles, los fundamentos y el sentimiento apuntan en la misma dirección, la probabilidad de acertar aumenta significativamente. Predistox analiza todos simultáneamente.</p>
        </div>
      </div>
    </div>
  );
}
