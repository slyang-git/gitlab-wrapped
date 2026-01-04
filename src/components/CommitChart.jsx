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

const CommitChart = ({ monthlyData, year }) => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const data = {
    labels: months,
    datasets: [
      {
        label: 'Commits',
        data: months.map((_, index) => {
          const monthKey = `${year}-${(index + 1).toString().padStart(2, '0')}`;
          return monthlyData[monthKey] || 0;
        }),
        backgroundColor: 'rgba(226, 67, 41, 0.8)',
        borderColor: 'rgba(226, 67, 41, 1)',
        borderWidth: 0,
        borderRadius: 4,
        borderSkipped: false,
        hoverBackgroundColor: 'rgba(252, 109, 38, 0.9)',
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
      title: {
        display: false,
      },
      tooltip: {
        backgroundColor: 'rgba(38, 38, 38, 0.95)',
        titleColor: '#f0f0f0',
        bodyColor: '#b0b0b0',
        borderColor: 'rgba(61, 61, 61, 1)',
        borderWidth: 1,
        padding: 12,
        displayColors: false,
        callbacks: {
          label: function (context) {
            return `Commits: ${context.parsed.y}`;
          }
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          stepSize: 1,
          color: '#808080',
          font: {
            size: 11
          }
        },
        grid: {
          color: 'rgba(61, 61, 61, 0.5)',
          drawBorder: false
        }
      },
      x: {
        ticks: {
          color: '#808080',
          font: {
            size: 11
          }
        },
        grid: {
          display: false,
          drawBorder: false
        }
      }
    },
    animation: {
      duration: 800,
      easing: 'easeOutQuart'
    }
  };

  return (
    <div className="card h-[350px]">
      <h3 className="text-lg font-semibold text-text-primary mb-6 flex items-center gap-2">
        <span>📊</span>
        <span>Monthly Commits in {year}</span>
      </h3>
      <div className="h-[240px]">
        <Bar data={data} options={options} />
      </div>
    </div>
  );
};

export default CommitChart;