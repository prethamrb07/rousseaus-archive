import { useMemo } from 'react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  type PieLabelRenderProps,
} from 'recharts';
import { motion } from 'framer-motion';
import './SubjectBalance.css';

interface SubjectBalanceProps {
  data: { subject: string; minutes: number; count: number; color: string }[];
}

interface TooltipPayloadItem {
  payload: { subject: string; minutes: number; count: number; color: string };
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
    <div className="subject-tooltip">
      <div className="subject-tooltip-name">{data.subject}</div>
      <div className="subject-tooltip-row">
        <span>Time: </span>
        <span className="subject-tooltip-value">
          {Math.round(data.minutes / 60 * 10) / 10}h
        </span>
      </div>
      <div className="subject-tooltip-row">
        <span>Tasks: </span>
        <span className="subject-tooltip-value">{data.count}</span>
      </div>
    </div>
  );
}

function renderCustomLabel(props: PieLabelRenderProps) {
  const { cx, cy, midAngle, innerRadius, outerRadius, percent } = props;
  if (percent < 0.06 || !cx || !cy || midAngle == null) return null;

  const RADIAN = Math.PI / 180;
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
  const x = cx + radius * Math.cos(-midAngle * RADIAN);
  const y = cy + radius * Math.sin(-midAngle * RADIAN);

  return (
    <text
      x={x}
      y={y}
      fill="white"
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={11}
      fontWeight={600}
    >
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  );
}

export default function SubjectBalance({ data }: SubjectBalanceProps) {
  const totalHours = useMemo(
    () => Math.round(data.reduce((sum, d) => sum + d.minutes, 0) / 60 * 10) / 10,
    [data]
  );

  if (data.length === 0) {
    return (
      <motion.div
        className="subject-balance-card"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <div className="subject-balance-header">
          <div className="subject-balance-title">Subject Balance</div>
        </div>
        <div className="subject-balance-empty">No active assignments</div>
      </motion.div>
    );
  }

  return (
    <motion.div
      className="subject-balance-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
    >
      <div className="subject-balance-header">
        <div className="subject-balance-title">Subject Balance</div>
      </div>

      <div className="subject-balance-chart-wrapper">
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie
              data={data}
              dataKey="minutes"
              nameKey="subject"
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={85}
              paddingAngle={3}
              strokeWidth={0}
              label={renderCustomLabel}
              labelLine={false}
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>

        <div className="subject-balance-center-text">
          <div className="subject-balance-center-value">{totalHours}h</div>
          <div className="subject-balance-center-label">Total</div>
        </div>
      </div>

      <div className="subject-balance-legend">
        {data.map((item) => (
          <div key={item.subject} className="subject-legend-item">
            <span
              className="subject-legend-dot"
              style={{ backgroundColor: item.color }}
            />
            <span className="subject-legend-name">{item.subject}</span>
            <span className="subject-legend-count">({item.count})</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
