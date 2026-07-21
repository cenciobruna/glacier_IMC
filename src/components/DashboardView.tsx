import React, { useState } from "react";
import { TrendingDown, TrendingUp, Minus, ArrowRight, Activity, Calendar, Scale, Ruler, Heart, Download } from "lucide-react";
import { MeasurementRecord, UserProfile, ActiveTab } from "../types";
import { formatDateBr, sortRecordsChronologically } from "../utils";

interface DashboardViewProps {
  records: MeasurementRecord[];
  profile: UserProfile;
  onNavigate: (tab: ActiveTab) => void;
}

export default function DashboardView({ records, profile, onNavigate }: DashboardViewProps) {
  const [chartView, setChartView] = useState<"peso" | "imc">("peso");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Chronologically sorted records (oldest to newest) for chart plotting
  const chronologicalRecords = sortRecordsChronologically(records);

  // Take up to the last 6 or 8 records for a clean chart
  const chartRecords = chronologicalRecords.slice(-8);

  const newestRecord = records[0] || null;

  const handleExportCSV = () => {
    if (records.length === 0) {
      return;
    }

    // Sort chronologically
    const sorted = [...records].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    // Generate CSV contents
    const headers = ["Data", "Peso (kg)", "Altura (cm)", "IMC", "Classificacao"];
    const rows = sorted.map((r) => [
      r.date,
      r.weight.toFixed(1),
      r.height,
      r.imc.toFixed(1),
      r.category
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) => row.map(val => `"${val}"`).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `glacier_imc_dados_${new Date().toISOString().split("T")[0]}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Calculate 30-day weight change
  const calculate30DayChange = () => {
    if (records.length < 2) {
      return {
        str: "0.0",
        label: "Estável",
        isLoss: false,
        isGain: false,
        totalStr: "0.0",
        totalIsLoss: false,
        totalIsGain: false,
        hasData: false
      };
    }
    const newest = records[0];
    const newestDate = new Date(newest.date);
    
    // Find the record closest to 30 days ago
    const targetDate = new Date(newestDate.getTime() - 30 * 24 * 60 * 60 * 1000);
    
    let closestRecord = records[records.length - 1];
    let minDiff = Math.abs(new Date(closestRecord.date).getTime() - targetDate.getTime());
    
    for (let i = 1; i < records.length; i++) {
      const diff = Math.abs(new Date(records[i].date).getTime() - targetDate.getTime());
      if (diff < minDiff) {
        minDiff = diff;
        closestRecord = records[i];
      }
    }
    
    const diffWeight = newest.weight - closestRecord.weight;
    const isLoss = diffWeight < 0;
    const isGain = diffWeight > 0;
    const str = `${isLoss ? "" : isGain ? "+" : ""}${diffWeight.toFixed(1)}`;
    const label = isLoss ? "Perda" : isGain ? "Ganho" : "Estável";
    
    // Total change from the oldest record
    const oldest = records[records.length - 1];
    const totalDiffWeight = newest.weight - oldest.weight;
    const totalIsLoss = totalDiffWeight < 0;
    const totalIsGain = totalDiffWeight > 0;
    const totalStr = `${totalIsLoss ? "" : totalIsGain ? "+" : ""}${totalDiffWeight.toFixed(1)}`;
    
    return {
      str,
      label,
      isLoss,
      isGain,
      totalStr,
      totalIsLoss,
      totalIsGain,
      hasData: true
    };
  };

  const weightMetrics = calculate30DayChange();

  // Render SVG Chart coordinates dynamically for both Peso and IMC
  const renderChartPaths = () => {
    if (chartRecords.length < 2) return { weightPathD: "", weightAreaD: "", imcPathD: "", imcAreaD: "", weightPoints: [], imcPoints: [] };

    const width = 800;
    const height = 180;
    const padding = 20;

    // Weight range
    const weightValues = chartRecords.map(r => r.weight);
    const minWeight = Math.min(...weightValues) * 0.98;
    const maxWeight = Math.max(...weightValues) * 1.02;
    const weightRange = maxWeight - minWeight || 1;

    // IMC range
    const imcValues = chartRecords.map(r => r.imc);
    const minImc = Math.min(...imcValues) * 0.98;
    const maxImc = Math.max(...imcValues) * 1.02;
    const imcRange = maxImc - minImc || 1;

    const weightPoints = chartRecords.map((r, index) => {
      const x = padding + (index * (width - padding * 2)) / (chartRecords.length - 1);
      const y = height - padding - ((r.weight - minWeight) * (height - padding * 2)) / weightRange;
      return { x, y, record: r, value: r.weight };
    });

    const imcPoints = chartRecords.map((r, index) => {
      const x = padding + (index * (width - padding * 2)) / (chartRecords.length - 1);
      const y = height - padding - ((r.imc - minImc) * (height - padding * 2)) / imcRange;
      return { x, y, record: r, value: r.imc };
    });

    // Helper to generate bezier curves
    const getPathD = (pts: { x: number, y: number }[]) => {
      let pathD = `M ${pts[0].x} ${pts[0].y}`;
      for (let i = 0; i < pts.length - 1; i++) {
        const p0 = pts[i];
        const p1 = pts[i + 1];
        const cpX1 = p0.x + (p1.x - p0.x) / 3;
        const cpY1 = p0.y;
        const cpX2 = p0.x + (2 * (p1.x - p0.x)) / 3;
        const cpY2 = p1.y;
        pathD += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`;
      }
      return pathD;
    };

    const weightPathD = getPathD(weightPoints);
    const imcPathD = getPathD(imcPoints);

    const weightAreaD = `${weightPathD} L ${weightPoints[weightPoints.length - 1].x} ${height} L ${weightPoints[0].x} ${height} Z`;
    const imcAreaD = `${imcPathD} L ${imcPoints[imcPoints.length - 1].x} ${height} L ${imcPoints[0].x} ${height} Z`;

    return { weightPathD, weightAreaD, imcPathD, imcAreaD, weightPoints, imcPoints };
  };

  const chartData = renderChartPaths();

  // Category styling
  const getCategoryColorClass = (cat: string) => {
    switch (cat) {
      case "Abaixo do peso":
        return "text-amber-500 bg-amber-500/10";
      case "Saudável":
        return "text-emerald-600 bg-emerald-600/10 dark:text-emerald-400 dark:bg-emerald-400/10";
      case "Sobrepeso":
        return "text-orange-500 bg-orange-500/10";
      case "Obesidade":
        return "text-rose-600 bg-rose-600/10 dark:text-rose-400 dark:bg-rose-400/10";
      default:
        return "text-primary bg-primary/10";
    }
  };

  return (
    <div className="space-y-6">
      {/* Bento Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: IMC Atual */}
        <div className="glass p-6 rounded-2xl flex flex-col justify-between hover:border-primary/30 transition-all shadow-sm">
          <span className="text-on-surface-variant dark:text-on-surface/70 text-sm font-medium flex items-center gap-2">
            <Activity className="w-4 h-4 text-primary dark:text-primary" />
            IMC Atual
          </span>
          <div className="mt-4 flex items-baseline gap-2 flex-wrap">
            <span className="text-3xl font-bold text-primary dark:text-primary font-headline">
              {newestRecord ? newestRecord.imc.toFixed(1) : "0.0"}
            </span>
            {newestRecord && (
              <span
                className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${getCategoryColorClass(
                  newestRecord.category
                )}`}
              >
                {newestRecord.category}
              </span>
            )}
          </div>
        </div>

        {/* Card 2: Peso Atual */}
        <div className="glass p-6 rounded-2xl flex flex-col justify-between hover:border-primary/20 transition-all shadow-sm">
          <span className="text-on-surface-variant dark:text-on-surface/70 text-sm font-medium flex items-center gap-2">
            <Scale className="w-4 h-4 text-primary dark:text-primary" />
            Peso Atual
          </span>
          <div className="mt-4 flex items-baseline gap-1">
            <span className="text-3xl font-bold text-on-surface dark:text-white font-headline">
              {newestRecord ? newestRecord.weight.toFixed(1) : "0.0"}
            </span>
            <span className="text-on-surface-variant dark:text-on-surface/60 text-sm">kg</span>
          </div>
        </div>

        {/* Card 3: Meta de Peso */}
        <div className="glass p-6 rounded-2xl flex flex-col justify-between hover:border-primary/20 transition-all shadow-sm">
          <span className="text-on-surface-variant dark:text-on-surface/70 text-sm font-medium flex items-center gap-2">
            <Heart className="w-4 h-4 text-primary dark:text-primary" />
            Meta de Peso
          </span>
          <div className="mt-4 flex items-baseline gap-1">
            <span className="text-3xl font-bold text-on-surface dark:text-white font-headline">
              {profile.targetWeight.toFixed(1)}
            </span>
            <span className="text-on-surface-variant dark:text-on-surface/60 text-sm">kg</span>
          </div>
        </div>

        {/* Card 4: Últimos 30 Dias */}
        <div className="glass p-6 rounded-2xl flex flex-col justify-between hover:border-primary/20 transition-all shadow-sm">
          <span className="text-on-surface-variant dark:text-on-surface/70 text-sm font-medium flex items-center gap-2">
            {weightMetrics.isLoss ? (
              <TrendingDown className="w-4 h-4 text-emerald-500" />
            ) : weightMetrics.isGain ? (
              <TrendingUp className="w-4 h-4 text-rose-500" />
            ) : (
              <Minus className="w-4 h-4 text-primary" />
            )}
            Últimos 30 Dias
          </span>
          <div className="mt-4 flex flex-col gap-1">
            <div className="flex items-baseline gap-1">
              <span
                className={`text-3xl font-bold font-headline ${
                  weightMetrics.isLoss
                    ? "text-emerald-600 dark:text-emerald-400"
                    : weightMetrics.isGain
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-on-surface dark:text-white"
                }`}
              >
                {weightMetrics.str}
              </span>
              <span className="text-on-surface-variant dark:text-on-surface/60 text-sm">kg</span>
              <span
                className={`text-[9px] ml-2 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                  weightMetrics.isLoss
                    ? "text-emerald-600 bg-emerald-500/10 dark:text-emerald-400"
                    : weightMetrics.isGain
                    ? "text-rose-600 bg-rose-500/10 dark:text-rose-400"
                    : "text-on-surface-variant bg-surface-container"
                }`}
              >
                {weightMetrics.label}
              </span>
            </div>
            {weightMetrics.hasData && (
              <p className="text-[11px] text-on-surface-variant/70 dark:text-on-surface/50 mt-1">
                Evolução total:{" "}
                <span
                  className={`font-bold ${
                    weightMetrics.totalIsLoss
                      ? "text-emerald-600 dark:text-emerald-400"
                      : weightMetrics.totalIsGain
                      ? "text-rose-600 dark:text-rose-400"
                      : ""
                  }`}
                >
                  {weightMetrics.totalStr} kg
                </span>{" "}
                desde o início
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Main Evolution Chart */}
      <div className="glass-elevated p-6 md:p-8 rounded-2xl border-primary/5 bg-surface-container-lowest shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h3 className="text-xl font-bold text-on-surface dark:text-white font-headline">
              Progresso de Saúde
            </h3>
            <p className="text-on-surface-variant dark:text-on-surface/60 text-sm">
              Evolução de Peso e IMC ao longo do tempo
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 self-start sm:self-center">
            {/* Custom chart legends */}
            <div className="flex flex-wrap items-center gap-4 text-xs font-bold bg-surface-container-low dark:bg-surface-container-highest/20 px-4 py-2 rounded-xl">
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-1.5 rounded-full bg-primary block"></span>
                <span className="text-on-surface-variant dark:text-on-surface/70">Peso (kg)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3.5 h-1.5 rounded-full bg-emerald-500 block"></span>
                <span className="text-on-surface-variant dark:text-on-surface/70">IMC</span>
              </div>
            </div>

            <button
              onClick={handleExportCSV}
              disabled={records.length === 0}
              className="px-4 py-2 bg-primary/10 hover:bg-primary/20 dark:bg-primary/10 dark:hover:bg-primary/20 text-primary dark:text-primary rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm border border-primary/20 disabled:opacity-40 disabled:cursor-not-allowed"
              title={records.length === 0 ? "Nenhum dado cadastrado para exportar" : "Exportar todas as medições para CSV"}
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar Dados</span>
            </button>
          </div>
        </div>

        {/* Chart Area */}
        <div className="relative h-72 w-full mt-4">
          {chartRecords.length < 2 ? (
            <div className="w-full h-full flex flex-col items-center justify-center text-on-surface-variant/70 gap-2 font-body text-center">
              <Calendar className="w-8 h-8 text-primary/40 animate-pulse" />
              <span>Não há dados suficientes para gerar o gráfico de evolução.</span>
              <span className="text-xs">Registre pelo menos 2 medições para começar.</span>
            </div>
          ) : (
            <div className="w-full h-full relative">
              <svg className="w-full h-full overflow-visible" viewBox="0 0 800 180" preserveAspectRatio="none">
                <defs>
                  <linearGradient id="chart-fill-weight" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.10"></stop>
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0"></stop>
                  </linearGradient>
                  <linearGradient id="chart-fill-imc" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity="0.08"></stop>
                    <stop offset="100%" stopColor="#10b981" stopOpacity="0"></stop>
                  </linearGradient>
                </defs>

                {/* Horizontal Grid Lines */}
                <line stroke="currentColor" strokeWidth="1" className="text-outline-variant/10" x1="0" x2="800" y1="1" y2="1"></line>
                <line stroke="currentColor" strokeWidth="1" className="text-outline-variant/10" x1="0" x2="800" y1="45" y2="45"></line>
                <line stroke="currentColor" strokeWidth="1" className="text-outline-variant/10" x1="0" x2="800" y1="90" y2="90"></line>
                <line stroke="currentColor" strokeWidth="1" className="text-outline-variant/10" x1="0" x2="800" y1="135" y2="135"></line>
                <line stroke="currentColor" strokeWidth="1" className="text-outline-variant/20" x1="0" x2="800" y1="179" y2="179"></line>

                {/* Area Fills */}
                {chartData.weightAreaD && (
                  <path d={chartData.weightAreaD} fill="url(#chart-fill-weight)"></path>
                )}
                {chartData.imcAreaD && (
                  <path d={chartData.imcAreaD} fill="url(#chart-fill-imc)"></path>
                )}

                {/* Weight Line Path */}
                {chartData.weightPathD && (
                  <path
                    className="drop-shadow-[0_2px_4px_rgba(0,102,134,0.15)]"
                    d={chartData.weightPathD}
                    fill="none"
                    stroke="var(--color-primary)"
                    strokeLinecap="round"
                    strokeWidth="3.5"
                  ></path>
                )}

                {/* IMC Line Path */}
                {chartData.imcPathD && (
                  <path
                    className="drop-shadow-[0_2px_4px_rgba(16,185,129,0.15)]"
                    d={chartData.imcPathD}
                    fill="none"
                    stroke="#10b981"
                    strokeLinecap="round"
                    strokeWidth="3.5"
                  ></path>
                )}

                {/* Hover Line Marker */}
                {hoveredIndex !== null && chartData.weightPoints[hoveredIndex] && (
                  <line
                    stroke="var(--color-primary)"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                    x1={chartData.weightPoints[hoveredIndex].x}
                    x2={chartData.weightPoints[hoveredIndex].x}
                    y1="0"
                    y2="180"
                  ></line>
                )}

                {/* Interactive Node Dots */}
                {chartData.weightPoints.map((pt, i) => {
                  const imcPt = chartData.imcPoints[i];
                  return (
                    <g key={i}>
                      {/* Invisible full-height interaction zone */}
                      <rect
                        x={pt.x - 15}
                        y="0"
                        width="30"
                        height="180"
                        className="fill-transparent cursor-pointer"
                        onMouseEnter={() => setHoveredIndex(i)}
                        onMouseLeave={() => setHoveredIndex(null)}
                      />
                      
                      {/* Weight dot */}
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={hoveredIndex === i ? "6.5" : "4"}
                        className="transition-all duration-150 pointer-events-none"
                        fill="var(--color-primary)"
                        stroke="var(--color-background)"
                        strokeWidth="1.5"
                      />
                      {hoveredIndex === i && (
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="10"
                          className="fill-none animate-ping pointer-events-none"
                          stroke="var(--color-primary)"
                          strokeWidth="1"
                          opacity="0.4"
                        />
                      )}

                      {/* IMC dot */}
                      <circle
                        cx={imcPt.x}
                        cy={imcPt.y}
                        r={hoveredIndex === i ? "6.5" : "4"}
                        className="transition-all duration-150 pointer-events-none"
                        fill="#10b981"
                        stroke="var(--color-background)"
                        strokeWidth="1.5"
                      />
                      {hoveredIndex === i && (
                        <circle
                          cx={imcPt.x}
                          cy={imcPt.y}
                          r="10"
                          className="fill-none animate-ping pointer-events-none"
                          stroke="#10b981"
                          strokeWidth="1"
                          opacity="0.4"
                        />
                      )}
                    </g>
                  );
                })}
              </svg>

              {/* Dynamic Tooltip Overlay */}
              {hoveredIndex !== null && chartData.weightPoints[hoveredIndex] && (
                <div
                  className="absolute p-3 rounded-xl text-xs border border-primary/20 dark:border-white/10 shadow-lg backdrop-blur-xl bg-surface-container-lowest/90 dark:bg-surface-container/95 text-on-surface z-20 pointer-events-none min-w-[120px] transition-all duration-100"
                  style={{
                    left: `${Math.min(
                      Math.max(chartData.weightPoints[hoveredIndex].x / 8 - 6, 2),
                      82
                    )}%`,
                    top: `${Math.max(
                      Math.min(chartData.weightPoints[hoveredIndex].y, chartData.imcPoints[hoveredIndex].y) - 95,
                      5
                    )}px`,
                  }}
                >
                  <p className="font-bold text-on-surface dark:text-white mb-1.5 border-b border-outline-variant/15 pb-1">
                    {formatDateBr(chartData.weightPoints[hoveredIndex].record.date)}
                  </p>
                  <div className="space-y-1">
                    <p className="flex items-center justify-between gap-3 text-primary font-semibold">
                      <span>Peso:</span>
                      <span>{chartData.weightPoints[hoveredIndex].value.toFixed(1)} kg</span>
                    </p>
                    <p className="flex items-center justify-between gap-3 text-emerald-500 font-semibold">
                      <span>IMC:</span>
                      <span>{chartData.imcPoints[hoveredIndex].value.toFixed(1)}</span>
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* X-Axis labels */}
        {chartRecords.length >= 2 && (
          <div className="flex justify-between mt-6 text-[10px] text-on-surface-variant dark:text-on-surface/40 font-bold tracking-widest uppercase">
            {chartRecords.map((r, i) => (
              <span
                key={i}
                className={
                  hoveredIndex === i
                    ? "text-primary dark:text-primary font-extrabold"
                    : ""
                }
              >
                {formatDateBr(r.date).split(" ")[1]?.replace(",", "") || ""}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Recent History Table */}
      <div className="glass rounded-2xl overflow-hidden shadow-sm border-primary/10">
        <div className="px-6 py-5 flex justify-between items-center bg-surface-container-low/40 dark:bg-surface-container-high/10 border-b border-outline-variant/20">
          <h3 className="font-bold text-on-surface dark:text-white font-headline">
            Histórico de Medições
          </h3>
          <button
            onClick={() => onNavigate("historico")}
            className="text-primary dark:text-primary text-sm font-bold flex items-center gap-1 hover:underline cursor-pointer"
          >
            Ver Tudo <ArrowRight className="w-4 h-4" />
          </button>
        </div>
        
        <div className="overflow-x-auto">
          {records.length === 0 ? (
            <div className="p-8 text-center text-on-surface-variant dark:text-on-surface/50 font-body text-sm">
              Nenhum registro encontrado. Comece adicionando sua primeira medição!
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="text-on-surface-variant dark:text-on-surface/50 font-bold text-[10px] uppercase tracking-widest bg-surface-container-low/20 dark:bg-surface-container-high/5 border-b border-outline-variant/10">
                  <th className="px-6 py-4 font-bold">Data</th>
                  <th className="px-6 py-4 font-bold">Peso (kg)</th>
                  <th className="px-6 py-4 font-bold">Altura (m)</th>
                  <th className="px-6 py-4 font-bold">IMC</th>
                  <th className="px-6 py-4 font-bold text-right">Tendência</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/10 dark:divide-white/5">
                {records.slice(0, 4).map((r) => (
                  <tr
                    key={r.id}
                    className="hover:bg-primary/[0.02] dark:hover:bg-white/[0.01] transition-colors group"
                  >
                    <td className="px-6 py-4.5 text-sm text-on-surface dark:text-on-surface-variant font-medium">
                      {formatDateBr(r.date)}
                    </td>
                    <td className="px-6 py-4.5 text-sm text-on-surface dark:text-white font-bold">
                      {r.weight.toFixed(1)}
                    </td>
                    <td className="px-6 py-4.5 text-sm text-on-surface dark:text-on-surface-variant">
                      {(r.height / 100).toFixed(2)}
                    </td>
                    <td className="px-6 py-4.5 text-sm">
                      <span className="text-primary dark:text-primary font-extrabold">
                        {r.imc.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4.5 text-right">
                      <div className="inline-flex items-center justify-end">
                        {r.trend === "down" ? (
                          <span className="text-emerald-500 dark:text-emerald-400 flex items-center gap-1 text-xs font-semibold">
                            <TrendingDown className="w-4.5 h-4.5" />
                          </span>
                        ) : r.trend === "up" ? (
                          <span className="text-rose-500 dark:text-rose-400 flex items-center gap-1 text-xs font-semibold">
                            <TrendingUp className="w-4.5 h-4.5" />
                          </span>
                        ) : (
                          <span className="text-on-surface-variant/40 dark:text-on-surface/30 flex items-center gap-1 text-xs">
                            <Minus className="w-4.5 h-4.5" />
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
