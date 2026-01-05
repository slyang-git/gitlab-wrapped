import React from 'react';
import { formatNumber } from '../utils/statistics';

const ProjectList = ({ projects, projectCommits, privacyMode }) => {
  const sortedProjects = projects
    .map(project => ({
      ...project,
      commitCount: projectCommits[project.id] || 0
    }))
    .filter(project => project.commitCount > 0)
    .sort((a, b) => b.commitCount - a.commitCount);

  if (sortedProjects.length === 0) {
    return (
      <div className="card text-center py-12">
        <div className="text-4xl mb-4">📦</div>
        <h3 className="text-lg font-semibold text-text-primary mb-2">Projects Involved</h3>
        <p className="text-text-muted text-sm">
          No projects involved this year
        </p>
      </div>
    );
  }

  const getRankDisplay = (index) => {
    if (index === 0) return { badge: '🥇', color: 'text-yellow-500' };
    if (index === 1) return { badge: '🥈', color: 'text-gray-400' };
    if (index === 2) return { badge: '🥉', color: 'text-orange-400' };
    return { badge: null, color: 'text-text-muted' };
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-text-primary flex items-center gap-2">
        <span>🚀</span>
        <span>Projects Involved ({sortedProjects.length})</span>
      </h3>

      <div className="space-y-2">
        {sortedProjects.map((project, index) => {
          const rank = getRankDisplay(index);
          return (
            <div
              key={project.id}
              className="card py-4 hover:border-accent-primary/30"
            >
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className={`w-8 text-center flex-shrink-0 ${rank.color}`}>
                    {rank.badge ? (
                      <span className="text-xl">{rank.badge}</span>
                    ) : (
                      <span className="text-sm font-medium">#{index + 1}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className={`font-medium text-text-primary text-sm truncate transition-all duration-300 ${privacyMode ? 'blur-sm select-none' : ''}`}>
                      {project.name}
                    </h4>
                    {project.path_with_namespace && (
                      <p className={`text-xs text-text-muted truncate mt-0.5 transition-all duration-300 ${privacyMode ? 'blur-sm select-none' : ''}`}>
                        {project.path_with_namespace}
                      </p>
                    )}
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-lg font-semibold text-accent-secondary">
                    {formatNumber(project.commitCount)}
                  </div>
                  <div className="text-[10px] text-text-muted uppercase">
                    commits
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-xl font-bold text-accent-blue">
              {sortedProjects.length}
            </div>
            <div className="text-xs text-text-muted">
              Total Projects
            </div>
          </div>
          <div>
            <div className="text-xl font-bold text-accent-green">
              {formatNumber(sortedProjects.reduce((sum, p) => sum + p.commitCount, 0))}
            </div>
            <div className="text-xs text-text-muted">
              Total Commits
            </div>
          </div>
          <div>
            <div className="text-xl font-bold text-accent-secondary">
              {sortedProjects.length > 0 ?
                Math.round(sortedProjects.reduce((sum, p) => sum + p.commitCount, 0) / sortedProjects.length) : 0
              }
            </div>
            <div className="text-xs text-text-muted">
              Avg per Project
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectList;