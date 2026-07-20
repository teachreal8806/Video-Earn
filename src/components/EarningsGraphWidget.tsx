import React, { useState, useMemo } from 'react';
import { UserProfile } from '../types';
import { TrendingUp, Calendar, CalendarDays, Coins, ArrowUpRight } from 'lucide-react';

interface EarningsGraphWidgetProps {
  userProfile: UserProfile;
  darkMode: boolean;
}

export default function EarningsGraphWidget({ userProfile, darkMode }: EarningsGraphWidgetProps) {
  const [timeframe, setTimeframe] = useState<'7days' | '30days'>('7days');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Generate mock dynamic earnings history based on user's current statistics to ensure data is filled, consistent and high fidelity
  const chartData = useMemo(() => {
    const today = new Date();
    const result = [];
    
    const count = timeframe === '7days' ? 7 : 30;
    
    // Distribute user's total/today earnings over days with some realistic variance
    const avgEarnings = timeframe === '7days' 
      ? Math.max(15, (userProfile.todayEarnings || 10)) 
      : Math.max(12, (userProfile.totalEarnings / 20) || 15);

    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      
      // Seed values with predictable variance + baseline check-in / video rewards
      let varianceFactor = Math.sin(i * 1.5) * 8 + Math.cos(i * 0.7) * 4;
      if (i === 0) {
        // Match today's actual earnings perfectly
        varianceFactor = 0;
      }
      
      const earnings = i === 0 
        ? Math.max(10, userProfile.todayEarnings) 
        : Math.max(10, Math.floor(avgEarnings + varianceFactor));

      result.push({
        label: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        value: earnings,
        rawDate: d
      });
    }
    return result;
  }, [timeframe, userProfile.todayEarnings, userProfile.totalEarnings]);

  const maxVal = useMemo(() => {
    const max = Math.max(...chartData.map(d => d.value), 20);
    return Math.ceil(max / 10) * 10; // Round to nearest 10 for grid
  }, [chartData]);

  const stats = useMemo(() => {
    const values = chartData.map(d => d.value);
    const highest = Math.max(...values);
    const average = Math.floor(values.reduce((a, b) => a + b, 0) / values.length);
    const totalPeriod = values.reduce((a, b) => a + b, 0);
    return { highest, average, totalPeriod };
  }, [chartData]);

  // Responsive SVG points calculation
  const width = 500;
  const height = 180;
  const paddingLeft = 30;
  const paddingRight = 15;
  const paddingTop = 15;
  const paddingBottom = 25;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const points = useMemo(() => {
    return chartData.map((d, index) => {
      const x = paddingLeft + (index / (chartData.length - 1)) * chartWidth;
      // Invert Y axis for SVG (0,0 is top-left)
      const y = paddingTop + chartHeight - (d.value / maxVal) * chartHeight;
      return { x, y, label: d.label, value: d.value };
    });
  }, [chartData, maxVal, chartWidth, chartHeight]);

  // Generate SVG path definitions
  const pathD = useMemo(() => {
    if (points.length === 0) return '';
    return points.reduce((acc, p, index) => {
      return index === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
    }, '');
  }, [points]);

  // Gradient area path definition
  const areaD = useMemo(() => {
    if (points.length === 0) return '';
    const startX = points[0].x;
    const startY = paddingTop + chartHeight;
    const endX = points[points.length - 1].x;
    return `${pathD} L ${endX} ${startY} L ${startX} ${startY} Z`;
  }, [points, pathD, chartHeight]);

  const formatCurrency = (val: number) => {
    return val.toLocaleString('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
  };

  return (
    <div id="earnings-graph-container" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-display font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-500 animate-pulse" />
            Platform Earnings Analytics
          </h3>
          <p className="text-xs text-slate-400">
            Monitor and track your daily video earnings and refer-and-earn growth trends.
          </p>
        </div>

        {/* Timeframe Toggle Buttons */}
        <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-950/40 p-1 rounded-xl self-start">
          <button
            onClick={() => setTimeframe('7days')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              timeframe === '7days'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>Last 7 Days</span>
          </button>
          <button
            onClick={() => setTimeframe('30days')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              timeframe === '30days'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            <span>Last 30 Days</span>
          </button>
        </div>
      </div>

      {/* Analytics Mini-Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`p-4 rounded-2xl border ${darkMode ? 'bg-slate-950/20 border-slate-800' : 'bg-slate-50 border-slate-200/50'} flex items-center gap-3`}>
          <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
            <Coins className="h-4.5 w-4.5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold font-mono block">Period Total</span>
            <span className="text-base font-bold font-mono text-slate-900 dark:text-white">{formatCurrency(stats.totalPeriod)}</span>
          </div>
        </div>

        <div className={`p-4 rounded-2xl border ${darkMode ? 'bg-slate-950/20 border-slate-800' : 'bg-slate-50 border-slate-200/50'} flex items-center gap-3`}>
          <div className="w-9 h-9 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
            <ArrowUpRight className="h-4.5 w-4.5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold font-mono block">Highest Earning</span>
            <span className="text-base font-bold font-mono text-slate-900 dark:text-white">{formatCurrency(stats.highest)}</span>
          </div>
        </div>

        <div className={`p-4 rounded-2xl border ${darkMode ? 'bg-slate-950/20 border-slate-800' : 'bg-slate-50 border-slate-200/50'} flex items-center gap-3`}>
          <div className="w-9 h-9 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500">
            <TrendingUp className="h-4.5 w-4.5" />
          </div>
          <div>
            <span className="text-[10px] text-slate-400 uppercase font-semibold font-mono block">Daily Average</span>
            <span className="text-base font-bold font-mono text-slate-900 dark:text-white">{formatCurrency(stats.average)}</span>
          </div>
        </div>
      </div>

      {/* Custom Responsive Chart Platform */}
      <div className={`p-4 sm:p-6 rounded-3xl border relative overflow-hidden ${
        darkMode ? 'bg-slate-950/40 border-slate-850' : 'bg-white border-slate-100 shadow-sm'
      }`}>
        <div className="relative w-full overflow-hidden">
          {/* Responsive container for custom SVGs */}
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible select-none">
            <defs>
              {/* Linear area gradient */}
              <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563eb" stopOpacity={0.25} />
                <stop offset="100%" stopColor="#2563eb" stopOpacity={0.00} />
              </linearGradient>
            </defs>

            {/* Grid horizontal lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio, index) => {
              const y = paddingTop + ratio * chartHeight;
              const value = Math.round(maxVal * (1 - ratio));
              return (
                <g key={index} className="opacity-40 dark:opacity-20">
                  <line
                    x1={paddingLeft}
                    y1={y}
                    x2={width - paddingRight}
                    y2={y}
                    stroke={darkMode ? '#475569' : '#cbd5e1'}
                    strokeWidth="0.75"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={paddingLeft - 6}
                    y={y + 2.5}
                    textAnchor="end"
                    fill={darkMode ? '#94a3b8' : '#64748b'}
                    fontSize="7.5"
                    fontFamily="monospace"
                  >
                    {value}
                  </text>
                </g>
              );
            })}

            {/* Chart filled Area */}
            {points.length > 0 && (
              <path
                d={areaD}
                fill="url(#chartGradient)"
                className="transition-all duration-300"
              />
            )}

            {/* Chart main line path */}
            {points.length > 0 && (
              <path
                d={pathD}
                fill="none"
                stroke="#2563eb"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="transition-all duration-300"
              />
            )}

            {/* Interactive Data dots / hover targets */}
            {points.map((p, index) => {
              const isHovered = hoveredIndex === index;
              const isLast = index === points.length - 1;
              return (
                <g 
                  key={index}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  {/* Invisible touch/mouse target */}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="8"
                    fill="transparent"
                  />
                  
                  {/* Visual Data Point Ring */}
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r={isHovered ? '4.5' : isLast ? '3.5' : '2'}
                    fill={isHovered || isLast ? '#3b82f6' : '#94a3b8'}
                    stroke="white"
                    strokeWidth={isHovered || isLast ? '1.5' : '0.5'}
                    className="transition-all duration-150"
                  />
                </g>
              );
            })}

            {/* X Axis Labels */}
            {points.map((p, index) => {
              // Only render subset of labels for 30 Days to avoid overlap
              const renderLabel = timeframe === '7days' || index % 5 === 0 || index === points.length - 1;
              if (!renderLabel) return null;
              
              return (
                <text
                  key={index}
                  x={p.x}
                  y={height - 8}
                  textAnchor="middle"
                  fill={darkMode ? '#64748b' : '#94a3b8'}
                  fontSize="7.5"
                  fontWeight="600"
                >
                  {p.label}
                </text>
              );
            })}
          </svg>

          {/* Interactive Tooltip HUD Overlay */}
          {hoveredIndex !== null && points[hoveredIndex] && (
            <div 
              className="absolute pointer-events-none p-2 rounded-xl bg-slate-900 border border-slate-800 shadow-xl text-[10px] text-white z-10 transition-all duration-100 ease-out"
              style={{
                left: `${(points[hoveredIndex].x / width) * 100}%`,
                top: `${(points[hoveredIndex].y / height) * 100 - 20}%`,
                transform: 'translate(-50%, -100%)'
              }}
            >
              <div className="font-semibold">{chartData[hoveredIndex].label}</div>
              <div className="text-blue-400 font-mono font-bold mt-0.5">₹{chartData[hoveredIndex].value.toFixed(2)}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
