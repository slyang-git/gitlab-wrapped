import React from 'react';
import { formatNumber } from '../utils/statistics';

const StatsOverview = ({ stats, user, year, baseUrl }) => {
  const { commits, mergeRequests, projects, achievements } = stats;

  const statCards = [
    {
      title: 'Total Commits',
      value: formatNumber(commits.total),
      subtitle: `Avg. ${commits.averagePerDay.toFixed(1)} per day`,
      icon: '📝',
      color: 'text-accent-secondary'
    },
    {
      title: 'Projects',
      value: projects.totalProjects,
      subtitle: projects.mostActiveProject ?
        `Top: ${projects.mostActiveProject.project.name}` :
        'No data',
      icon: '🚀',
      color: 'text-accent-green'
    },
    {
      title: 'Merge Requests',
      value: mergeRequests.total,
      subtitle: `Merge rate ${mergeRequests.mergeRate}%`,
      icon: '🔀',
      color: 'text-accent-blue'
    },
    {
      title: 'Active Days',
      value: Object.keys(commits.dailyData).length,
      subtitle: 'Days with commits',
      icon: '🔥',
      color: 'text-accent-secondary'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Header Title */}
      <div className="text-center pt-12 pb-8 space-y-3">
        <div className="flex items-center justify-center gap-2 mb-1">
          <span className="px-2 py-0.5 rounded bg-accent-primary/10 border border-accent-primary/20 text-[10px] uppercase tracking-widest text-accent-primary font-bold">
            Self-hosted Instance
          </span>
          <span className="text-[10px] text-text-muted opacity-50">•</span>
          <span className="text-[10px] text-text-muted uppercase tracking-wider">Private Server</span>
        </div>
        <h2 className="text-3xl md:text-4xl lg:text-5xl font-bold text-text-primary tracking-tight">
          GitLab Wrapped in {year}
        </h2>
        <div className="w-20 h-1.5 bg-accent-secondary mx-auto rounded-full opacity-60"></div>
      </div>

      {/* Main Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card, index) => (
          <div key={index} className="stat-card">
            <div className="flex items-center gap-3 mb-3">
              <span className="text-2xl">{card.icon}</span>
              <span className={`text-2xl font-bold ${card.color}`}>
                {card.value}
              </span>
            </div>
            <div>
              <p className="text-sm font-medium text-text-primary">
                {card.title}
              </p>
              <p className="text-xs text-text-muted mt-0.5 truncate">
                {card.subtitle}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Best Performance */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">📅</span>
            <h3 className="text-sm font-medium text-text-secondary">Most Active Month</h3>
          </div>
          <div className="text-2xl font-bold text-text-primary">
            {new Date(commits.mostActiveMonth.month).toLocaleString('default', { month: 'long' })}
          </div>
          <div className="text-sm text-accent-secondary">
            {commits.mostActiveMonth.count} Commits
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">💻</span>
            <h3 className="text-sm font-medium text-text-secondary">Most Active Day</h3>
          </div>
          <div className="text-2xl font-bold text-text-primary">
            {stats.activity.mostActiveWeekday.day}
          </div>
          <div className="text-sm text-accent-green">
            {stats.activity.mostActiveWeekday.count} Commits
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">🔥</span>
            <h3 className="text-sm font-medium text-text-secondary">Longest Streak</h3>
          </div>
          <div className="text-2xl font-bold text-text-primary">
            {stats.activity.longestStreak} Days
          </div>
          <div className="text-sm text-accent-secondary">
            Consecutive active
          </div>
        </div>

        <div className="card">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-lg">🏆</span>
            <h3 className="text-sm font-medium text-text-secondary">Achievements</h3>
          </div>
          <div className="text-2xl font-bold text-text-primary">
            {achievements.length}
          </div>
          <div className="text-sm text-accent-blue">
            Earned this year
          </div>
        </div>
      </div>

      {/* Achievement Display */}
      {achievements.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
            <span>🏆</span>
            <span>Annual Achievements</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {achievements.map((achievement, index) => (
              <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-bg-tertiary">
                <span className="text-2xl">{achievement.icon}</span>
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-text-primary text-sm">
                    {achievement.name}
                  </h4>
                  <p className="text-xs text-text-muted mt-0.5">
                    {achievement.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StatsOverview;
