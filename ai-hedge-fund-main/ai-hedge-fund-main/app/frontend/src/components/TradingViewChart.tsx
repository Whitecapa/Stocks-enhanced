import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    TradingView: any;
  }
}

interface TradingViewChartProps {
  symbol: string;
}

export default function TradingViewChart({ symbol }: TradingViewChartProps) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const gaugeContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Limpiar contenedores antes de re-renderizar para evitar duplicados
    if (chartContainerRef.current) chartContainerRef.current.innerHTML = '';
    if (gaugeContainerRef.current) gaugeContainerRef.current.innerHTML = '';

    // Función para crear scripts de TradingView
    const createWidget = (container: HTMLDivElement, src: string, config: any) => {
      const script = document.createElement('script');
      script.src = src;
      script.type = 'text/javascript';
      script.async = true;
      script.innerHTML = JSON.stringify(config);
      container.appendChild(script);
    };

    // Configuración del Gráfico Principal (Más inteligente con el exchange)
    // Si el símbolo no tiene exchange, TradingView lo buscará automáticamente
    const chartConfig = {
      "autosize": true,
      "symbol": symbol.includes(':') ? symbol : `${symbol}`,
      "interval": "D",
      "timezone": "Etc/UTC",
      "theme": "dark",
      "style": "1",
      "locale": "es",
      "toolbar_bg": "#f1f3f6",
      "enable_publishing": false,
      "hide_side_toolbar": false,
      "allow_symbol_change": true,
      "container_id": "tradingview_chart"
    };

    createWidget(
      chartContainerRef.current!,
      "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js",
      chartConfig
    );

    // Configuración del Medidor de Sentimiento (Technical Analysis)
    const gaugeConfig = {
      "interval": "1D",
      "width": "100%",
      "isTransparent": true,
      "height": "100%",
      "symbol": symbol.includes(':') ? symbol : `${symbol}`,
      "showIntervalTabs": true,
      "locale": "es",
      "colorTheme": "dark"
    };

    createWidget(
      gaugeContainerRef.current!,
      "https://s3.tradingview.com/external-embedding/embed-widget-technical-analysis.js",
      gaugeConfig
    );

  }, [symbol]); // Se ejecuta cada vez que cambia el símbolo

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[600px]">
      <div className="lg:col-span-3 bg-[#0f0f1e] rounded-3xl overflow-hidden border border-white/5 relative shadow-2xl">
        <div id="tradingview_chart" ref={chartContainerRef} className="w-full h-full" />
      </div>
      <div className="lg:col-span-1 bg-[#0f0f1e] rounded-3xl overflow-hidden border border-white/5 p-4 shadow-2xl flex flex-col">
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/20 mb-4 text-center">Sentimiento del Mercado</h3>
        <div ref={gaugeContainerRef} className="flex-1 w-full" />
      </div>
    </div>
  );
}
