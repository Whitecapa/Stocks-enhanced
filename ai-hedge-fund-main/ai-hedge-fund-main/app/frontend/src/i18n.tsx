import { createContext, useContext, useState, ReactNode } from 'react';
type Lang = 'en' | 'es'; type T = Record<string, string>;
const en: T = {}; // Mantener vacío para priorizar español
const es: T = {
  home:'Inicio',analyze:'Analizar',pricing:'Planes',login:'Iniciar Sesión',register:'Registrarse',logout:'Salir',
  auth_email:'Correo electrónico',auth_password:'Contraseña',auth_login_desc:'Inicia sesión en la terminal de Predistox',auth_register_desc:'Crea tu cuenta de inversor gratuita',auth_no_account:'¿No tienes cuenta?',auth_has_account:'¿Ya tienes cuenta?',auth_check_email:'¡Cuenta creada! Revisa tu correo para confirmar.',
  hero_badge:'Consenso de Expertos con IA',hero_title1:'Predice Acciones',hero_title2:'Con Leyendas de Wall St.',
  hero_desc:'Obtén veredictos de COMPRA / VENTA basados en el consenso de estrategas inspirados en Warren Buffett, Jim Simons, Ray Dalio y George Soros.',
  hero_cta:'Entrar a la Terminal — Gratis',hero_cta2:'Ver Planes',
  hiw_title:'Cómo Funciona',hiw_s1_t:'Busca Cualquier Activo',hiw_s1_d:'Ingresa el ticker o nombre de la empresa (Apple, Tesla, NVIDIA).',
  hiw_s2_t:'Consenso Multi-Agente',hiw_s2_d:'Cuatro analistas de élite procesan datos fundamentales, técnicos y sentimentales.',
  hiw_s3_t:'Veredicto Justificado',hiw_s3_d:'Recibe una señal clara con una justificación profunda y escenarios probabilísticos.',
  agents_title:'Tus 4 Analistas de Élite',agents_desc:'Cada analista encarna una filosofía de inversión probada en el tiempo.',
  cta_title:'¿Listo para operar?',cta_desc:'Empieza hoy con 3 Stoks gratuitos. Sin tarjetas de crédito.',cta_btn:'Comenzar Análisis →',
  footer_disclaimer:'No es asesoría financiera. Solo con fines educativos e informativos.',
  analysis_title:'Terminal de Análisis',analysis_desc:'Ingresa un activo para consultar al comité de expertos',
  analysis_placeholder:'Ej: Apple, NU, MELI...',analysis_btn:'Analizar',analysis_loading:'Consultando expertos...',
  analysis_agents_loading:'Comité de expertos analizando',analysis_wait:'Estamos procesando billones de puntos de datos...',
  analysis_error:'Error: Ingresa un activo válido.',analysis_no_stoks:'Sin Stoks. Por favor, adquiere más para continuar.',
  analysis_risk:'Riesgo',analysis_confidence:'convicción',analysis_advanced:'Avanzado: Fecha de proyección',
  proj_title:'Objetivo a',proj_median:'Precio Objetivo',proj_profit:'Probabilidad de Éxito',
  proj_best:'Mejor Caso (95°)',proj_worst:'Peor Caso (5°)',proj_days:'días de mercado',
  scen_title:'Escenarios de Mercado',scen_return:'retorno esperado',agents_consensus:'Consenso del Comité',summary_title:'Racional del Análisis',
  disclaimer:'⚠️ No es asesoría financiera. Predistox es una herramienta de apoyo para el análisis educativo.',
  biz_title:'Planes e Inversión',biz_desc:'Cada análisis consume 1 Stok. Selecciona el plan que mejor se adapte a tu operativa.',
  biz_free:'Gratis',biz_pro:'Pro',biz_ent:'Institucional',biz_forever:'siempre',biz_month:'/mes',biz_rec:'MÁS POPULAR',
  biz_f1:'3 Stoks diarios (auto-recarga)',biz_f2:'Cobertura global completa',biz_f3:'Consenso de 4 estrategas leyenda',biz_f4:'Escenarios básicos',biz_f5:'Soporte estándar',
  biz_p1:'50 Stoks mensuales',biz_p2:'Procesamiento prioritario',biz_p3:'Proyecciones avanzadas personalizadas',biz_p4:'Reportes PDF descargables',biz_p5:'Listas de seguimiento',biz_p6:'Alertas de cambio de veredicto',biz_p7:'Soporte prioritario',
  biz_e1:'Stoks Ilimitados',biz_e2:'Acceso vía API',biz_e3:'Solución Marca Blanca',biz_e4:'Múltiples asientos de analista',biz_e5:'Integración con TradingView Pro',biz_e6:'Soporte dedicado 24/7',
  biz_cta_free:'Empezar Gratis',biz_cta_pro:'Mejorar a Pro',biz_cta_ent:'Contactar Ventas',
  biz_buy_title:'Adquirir Stoks',biz_buy_desc:'Compra Stoks individuales para análisis puntuales',
  biz_adv:'¿Por qué Predistox?',biz_footer:'La inteligencia de un Hedge Fund al alcance de tu mano.',
  biz_a1_t:'Reducción de Sesgo',biz_a1_d:'El consenso de 4 mentes maestras elimina el sesgo individual de la IA.',
  biz_a2_t:'Análisis Probabilístico',biz_a2_d:'Simulaciones de Monte Carlo para entender el riesgo real.',
  biz_a3_t:'Cobertura Mundial',biz_a3_d:'Analizamos activos en NYSE, NASDAQ, B3, LSE y más.',
  biz_a4_t:'Eficiencia Extrema',biz_a4_d:'Resultados institucionales en cuestión de segundos.',
};
const translations: Record<Lang, T> = { en: es, es }; // Forzamos español incluso si pide inglés
interface LangCtx { lang: Lang; setLang: (l: Lang) => void; t: (k: string) => string; }
const LangContext = createContext<LangCtx>({ lang: 'es', setLang: () => {}, t: (k) => k });
export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>('es');
  const t = (k: string) => translations[lang][k] || translations['es'][k] || k;
  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}
export const useLang = () => useContext(LangContext);
