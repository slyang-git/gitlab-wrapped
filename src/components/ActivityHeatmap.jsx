import React from 'react';
import { format, startOfYear, endOfYear, eachDayOfInterval } from 'date-fns';

const ActivityHeatmap = ({ dailyData, year }) => {
  const yearStart = new Date(Date.UTC(year, 0, 1));
  const yearEnd = new Date(Date.UTC(year, 11, 31, 23, 59, 59));
  const days = eachDayOfInterval({ start: yearStart, end: yearEnd });

  // GitHub/GitLab style colors
  const getCommitColor = (count) => {
    if (count === 0) return 'var(--color-bg-tertiary)';
    if (count <= 2) return '#0e4429';
    if (count <= 5) return '#006d32';
    if (count <= 10) return '#26a641';
    return '#39d353';
  };

  // Group days into weeks for horizontal display
  const weeks = [];
  let currentWeek = Array(7).fill(null);

  // Map getUTCDay() to 0-indexed row (Mon=0, ..., Sun=6)
  const dayRowMap = [6, 0, 1, 2, 3, 4, 5];

  days.forEach((day) => {
    const yearPart = day.getUTCFullYear();
    const monthPart = day.getUTCMonth() + 1;
    const datePart = day.getUTCDate();
    const dayKey = `${yearPart}-${monthPart.toString().padStart(2, '0')}-${datePart.toString().padStart(2, '0')}`;

    const commitCount = dailyData[dayKey] || 0;
    const dayOfWeek = day.getUTCDay();
    const rowIdx = dayRowMap[dayOfWeek];

    currentWeek[rowIdx] = {
      count: commitCount,
      date: day,
      formatted: dayKey
    };

    // If it's Sunday (6 in rowIdx) or the last day of the processed days
    if (rowIdx === 6) {
      weeks.push([...currentWeek]);
      currentWeek = Array(7).fill(null);
    }
  });

  // Push the last partial week if it's not empty
  if (currentWeek.some(d => d !== null)) {
    weeks.push(currentWeek);
  }

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="card w-full">
      <h3 className="text-lg font-semibold text-text-primary mb-6 flex items-center gap-2">
        <span>📈</span>
        <span>Activity Heatmap {year}</span>
      </h3>

      <div className="relative">
        {/* Month Labels */}
        <div className="flex text-[10px] text-text-muted mb-2 ml-[42px]">
          {monthNames.map((month, i) => (
            <div key={i} className="flex-1 text-left" style={{ minWidth: 'calc(100% / 12)' }}>
              {month}
            </div>
          ))}
        </div>

        {/* Heatmap Grid with Labels */}
        <div className="grid grid-flow-col grid-rows-7 gap-[3px] w-full">
          {/* Day Labels Column (First 7 cells) */}
          {weekDays.map((day, i) => (
            <div key={`label-${i}`} className="text-[10px] text-text-muted pr-3 flex items-center justify-end whitespace-nowrap h-full min-w-[32px]">
              {day}
            </div>
          ))}

          {/* Squares (Subsequent columns) */}
          {weeks.flatMap((week, weekIdx) =>
            [0, 1, 2, 3, 4, 5, 6].map((dayOffset) => {
              const day = week[dayOffset];
              return (
                <div
                  key={`${weekIdx}-${dayOffset}`}
                  className="w-full aspect-square rounded-[2px] transition-transform hover:scale-125 hover:z-10 cursor-alias"
                  style={{
                    backgroundColor: day ? getCommitColor(day.count) : 'var(--color-bg-tertiary)',
                    opacity: day ? 1 : 0.1
                  }}
                  title={day ? `${day.formatted}: ${day.count} commits` : ''}
                />
              );
            })
          )}
        </div>

        {/* Legend */}
        <div className="flex items-center justify-end mt-6 gap-2 text-[10px] text-text-muted">
          <span>Less</span>
          <div className="flex gap-1">
            <div className="w-2.5 h-2.5 rounded-[2px] border border-white/5" style={{ backgroundColor: 'var(--color-bg-tertiary)' }}></div>
            <div className="w-2.5 h-2.5 rounded-[2px]" style={{ backgroundColor: '#0e4429' }}></div>
            <div className="w-2.5 h-2.5 rounded-[2px]" style={{ backgroundColor: '#006d32' }}></div>
            <div className="w-2.5 h-2.5 rounded-[2px]" style={{ backgroundColor: '#26a641' }}></div>
            <div className="w-2.5 h-2.5 rounded-[2px]" style={{ backgroundColor: '#39d353' }}></div>
          </div>
          <span>More</span>
        </div>
      </div>
    </div>
  );
};

export default ActivityHeatmap;