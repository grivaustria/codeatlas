import { BarElement, CategoryScale, Chart as ChartJS, Legend, LinearScale, Title, Tooltip } from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(BarElement, CategoryScale, LinearScale, Title, Tooltip, Legend);

type BarChartProps = {
  labels: string[];
  values: number[];
  seriesLabel: string;
  max?: number;
  /** Any CSS colour; defaults to the current text colour at 60 %. */
  color?: string;
};

export function BarChart({ labels, values, seriesLabel, max, color = 'rgb(100 116 139 / 0.6)' }: BarChartProps) {
  return (
    <div className="w-full">
      <Bar
        data={{ labels, datasets: [{ label: seriesLabel, data: values, backgroundColor: color, borderWidth: 1 }] }}
        options={{ responsive: true, plugins: { legend: { position: 'top' } }, scales: { y: { beginAtZero: true, max } } }}
      />
    </div>
  );
}
