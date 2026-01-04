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
  let currentWeek = [];

  // Fill leading empty days of first week
  const startDay = yearStart.getUTCDay(); // 0 (Sun) to 6 (Sat)
  // We want Monday (1) to be the first row. Sunday (0) will be last row.
  // Rows: 1, 2, 3, 4, 5, 6, 0 (Mon-Sun)
  const dayRowMap = [6, 0, 1, 2, 3, 4, 5]; // Map getDay() to 0-indexed row (Mon=0, ..., Sun=6)

  // Actually, standard is Sun (top) to Sat (bottom) or Mon to Sun.
  // Let's use Mon (top) to Sun (bottom).

  days.forEach((day) => {
    const dayKey = format(day, 'yyyy-MM-dd');
    const commitCount = dailyData[dayKey] || 0;
    const dayOfWeek = day.getUTCDay();

    currentWeek[dayRowMap[dayOfWeek]] = {
      count: commitCount,
      date: day,
      formatted: dayKey
    };

    if (dayOfWeek === 0 || day.getTime() === yearEnd.getTime()) {
      weeks.push([...currentWeek]);
      currentWeek = [];
    }
  });

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const weekDays = ['M', '', 'W', '', 'F', '', 'S'];

  return (
    <div className="card w-full">
      <h3 className="text-lg font-semibold text-text-primary mb-6 flex items-center gap-2">
        <span>📈</span>
        <span>Activity Heatmap {year}</span>
      </h3>

      <div className="relative">
        <div className="flex text-[10px] text-text-muted mb-2 ml-10">
          {monthNames.map((month, i) => (
            <div key={i} className="flex-1 text-left" style={{ minWidth: 'calc(100% / 12)' }}>
              {month}
            </div>
          ))}
        </div>

        <div className="flex">
          {/* Day Labels */}
          <div className="flex flex-col gap-[3px] text-[10px] text-text-muted mr-3 w-7 pt-1">
            {weekDays.map((day, i) => (
              <div key={i} className="h-2.5 flex items-center justify-end">
                {day}
              </div>
            ))}
          </div>

          {/* Heatmap Grid */}
          <div className="flex-1 flex gap-[3px]">
            {weeks.map((week, weekIndex) => (
              <div key={weekIndex} className="flex flex-col gap-[3px] flex-1">
                {[0, 1, 2, 3, 4, 5, 6].map((dayOffset) => {
                  const day = week[dayOffset];
                  return (
                    <div
                      key={dayOffset}
                      className="w-full aspect-square rounded-[2px] transition-transform hover:scale-125 hover:z-10 cursor-alias"
                      style={{
                        backgroundColor: day ? getCommitColor(day.count) : 'transparent',
                        opacity: day ? 1 : 0.2
                      }}
                      title={day ? `${day.formatted}: ${day.count} commits` : ''}
                    />
                  );
                })}
              </div>
            ))}
          </div>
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