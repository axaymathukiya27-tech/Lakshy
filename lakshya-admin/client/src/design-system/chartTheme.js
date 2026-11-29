/**
 * Centralized Chart.js Titanium & Ice visual configuration.
 */
export const TI_CHART_PALETTE = [
  '#83D8FF', // Ice Crystal
  '#37B9F4', // Arctic Blue
  '#42D99B', // Emerald Success
  '#D2E8F5', // Frosted Silver
  '#FBBF24', // Amber Accent
  '#5E8AA8', // Titanium Slate
];

export const tiChartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'bottom',
      labels: {
        usePointStyle: true,
        padding: 16,
        color: '#D2E8F5',
        font: { size: 11, weight: '600', family: "'Inter', sans-serif" },
      },
    },
    tooltip: {
      backgroundColor: 'rgba(10, 24, 38, 0.94)',
      titleColor: '#F2F8FC',
      bodyColor: '#D2E8F5',
      borderColor: 'rgba(131, 216, 255, 0.35)',
      borderWidth: 1,
      padding: 12,
      cornerRadius: 10,
      displayColors: true,
    },
  },
};

export const tiScaleOptions = {
  y: {
    beginAtZero: true,
    grid: { color: 'rgba(148, 216, 248, 0.10)', drawBorder: false },
    ticks: { color: '#A9C4D6', font: { size: 11 } },
  },
  x: {
    grid: { display: false },
    ticks: { color: '#A9C4D6', font: { size: 11 } },
  },
};

