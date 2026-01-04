import React from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    Filler
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

const PeakHoursChart = ({ hourlyData }) => {
    // Safe check for missing or legacy data
    const safeHourlyData = hourlyData && Array.isArray(hourlyData) ? hourlyData : Array(24).fill(0);

    const chartData = {
        labels: Array.from({ length: 24 }, (_, i) => `${i}:00`),
        datasets: [
            {
                label: 'Commits',
                data: safeHourlyData,
                backgroundColor: 'rgba(226, 67, 41, 0.6)',
                borderColor: '#e24329',
                borderWidth: 1,
                borderRadius: 4,
                hoverBackgroundColor: '#fc6d26',
            },
        ],
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false,
            },
            tooltip: {
                backgroundColor: '#161b22',
                titleColor: '#f0f6fc',
                bodyColor: '#8b949e',
                borderColor: '#30363d',
                borderWidth: 1,
                callbacks: {
                    label: (context) => `${context.raw} commits`
                }
            },
        },
        scales: {
            y: {
                beginAtZero: true,
                grid: {
                    color: 'rgba(48, 54, 61, 0.5)',
                },
                ticks: {
                    color: '#8b949e',
                    font: {
                        size: 10,
                    },
                },
            },
            x: {
                grid: {
                    display: false,
                },
                ticks: {
                    color: '#8b949e',
                    font: {
                        size: 9,
                    },
                    maxRotation: 0,
                    autoSkip: true,
                    maxTicksLimit: 12
                },
            },
        },
    };

    const maxHour = safeHourlyData.indexOf(Math.max(...safeHourlyData));
    const peakTime = `${maxHour}:00 - ${maxHour + 1}:00`;

    const timezoneOffset = parseInt(import.meta.env.VITE_GITLAB_TIMEZONE_OFFSET || '0');
    const tzLabel = timezoneOffset === 0 ? 'UTC' : `UTC${timezoneOffset > 0 ? '+' : ''}${timezoneOffset}`;

    return (
        <div className="card h-[350px]">
            <div className="flex items-center justify-between mb-6">
                <div className="flex flex-col">
                    <h3 className="text-lg font-semibold text-text-primary flex items-center gap-2">
                        <span>🕒</span>
                        <span>Peak Contribution Hours</span>
                    </h3>
                    <p className="text-[10px] text-text-muted mt-0.5 ml-7">Timezone: {tzLabel}</p>
                </div>
                <div className="text-right">
                    <p className="text-[10px] text-text-muted uppercase tracking-wider">Most Active</p>
                    <p className="text-sm font-bold text-accent-secondary">{peakTime}</p>
                </div>
            </div>
            <div className="h-[240px]">
                <Bar data={chartData} options={options} />
            </div>
        </div>
    );
};

export default PeakHoursChart;
