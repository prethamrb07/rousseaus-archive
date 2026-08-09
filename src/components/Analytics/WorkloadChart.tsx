import { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { motion } from 'framer-motion';
import { BarChart3 } from 'lucide-react';
import './WorkloadChart.css';

interface WorkloadChartProps {
  data: { day: string; hours: number; tasks: number }[];
}

interface TooltipPayloadItem {
  payload: { day: string; hours: number; tasks: number };
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipPayloadItem[];
}) {
  if (!active || !payload?.length) return null;

  const data = payload[0].payload;
  return (
    <div className="workload-tooltip">
      <div className="workload-tooltip-day">{data.day}</div>
      <div className="workload-tooltip-row">
        <span>Hours</span>
        <span className="workload-tooltip-value">{data.hours}h</span>
      </div>
      <div className="workload-tooltip-row">
        <span>Tasks</span>
        <span className="workload-tooltip-value">{data.tasks}</span>
      </div>
    </div>
  );
}

export default function WorkloadChart({ data }: WorkloadChartProps) {
  const maxHours = useMemo(
    () => Math.max(...data.map((d) => d.hours), 1),
    [data]
  );

  // Generate bar colors with gradient intensity based on value
  const getBarFill = (hours: number) => {
    const intensity = Math.max(0.35, hours / maxHours);
    return `rgba(255, 255, 255, ${intensity})`;
  };

  return (
    <motion.div
      className="workload-chart-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      <div className="workload-chart-header">
        <div className="workload-chart-title">Weekly Workload</div>
        <div className="workload-chart-badge">
          <BarChart3 size={12} />
          This Week
        </div>
      </div>

      <div className="workload-chart-container">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
            barCategoryGap="25%"
          >
            <defs>
              <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={1} />
                <stop offset="100%" stopColor="var(--color-accent)" stopOpacity={0.8} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="var(--chart-grid)"
              vertical={false}
            />
            <XAxis
              dataKey="day"
              tick={{ fill: 'var(--chart-text)', fontSize: 12 }}
              axisLine={{ stroke: 'var(--chart-grid)' }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: 'var(--chart-text)', fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              unit="h"
            />
            <Tooltip
              content={<CustomTooltip />}
              cursor={{ fill: 'var(--color-surface-hover)', radius: 6 }}
            />
            <Bar
              dataKey="hours"
              radius={[6, 6, 0, 0]}
              maxBarSize={48}
            >
              {data.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={entry.hours > 0 ? 'url(#barGradient)' : getBarFill(entry.hours)}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}
