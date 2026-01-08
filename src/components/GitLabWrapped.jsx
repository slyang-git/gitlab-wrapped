import React, { useState, useEffect, useRef } from 'react';
import { toPng } from 'html-to-image';
import GitLabAPI from '../services/gitlabApi';
import { calculateYearlyStats } from '../utils/statistics';
import TokenInput from './TokenInput';
import StatsOverview from './StatsOverview';
import CommitChart from './CommitChart';
import ActivityHeatmap from './ActivityHeatmap';
import ProjectList from './ProjectList';
import PeakHoursChart from './PeakHoursChart';

const GitLabWrapped = () => {
  const [config, setConfig] = useState(null);
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState({ current: 0, total: 0, stage: '', projectName: '' });
  const [error, setError] = useState(null);
  const [sharing, setSharing] = useState(false);
  const [privacyMode, setPrivacyMode] = useState(false);
  const [theme, setTheme] = useState('default');
  const dashboardRef = useRef(null);

  // Dynamic backend URL based on current hostname to support LAN sharing
  const BACKEND_URL = `http://${window.location.hostname}:3001`;

  useEffect(() => {
    if (config) {
      fetchData();
    }
  }, [config]);

  useEffect(() => {
    const root = document.documentElement;
    const themeClasses = [
      'theme-retro',
      'theme-terminal',
      'theme-blueprint',
      'theme-industrial',
      'theme-pixel',
      'theme-circuit',
      'theme-dashboard',
      'theme-mission'
    ];
    root.classList.remove(...themeClasses);
    if (theme !== 'default') {
      root.classList.add(`theme-${theme}`);
    }
  }, [theme]);

  // Helper to hash token (must match server's hash logic)
  const getTokenHash = (token) => {
    let hash = 0;
    for (let i = 0; i < token.length; i++) {
      const char = token.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    return hash.toString();
  };

  const fetchData = async (force = false) => {
    if (!config) return;
    setLoading(true);
    setError(null);
    const api = new GitLabAPI(config.baseUrl, config.token);
    const tokenHash = getTokenHash(config.token);

    try {
      // Step 0: Check Local Cache (unless forcing refresh)
      if (!force) {
        setLoadingProgress({ current: 0, total: 0, stage: 'Checking local cache...', projectName: '' });
        try {
          const cacheResponse = await fetch(`${BACKEND_URL}/api/cache/${tokenHash}/${config.year}`);
          const cacheResult = await cacheResponse.json();

          if (cacheResult.success) {
            const cachedStats = cacheResult.data.stats;
            const currentTz = parseInt(import.meta.env.VITE_GITLAB_TIMEZONE_OFFSET || '0');
            const cachedTz = cacheResult.data.timezoneOffset ?? -999;

            if (cachedStats && cachedStats.activity && Array.isArray(cachedStats.activity.hourlyData) && currentTz === cachedTz) {
              console.log('📦 Data loaded from local cache');
              setStats(cachedStats);
              setProjects(cacheResult.data.projects);
              setUser(cacheResult.data.user);
              setLoading(false);
              return;
            }
          }
        } catch (cacheErr) {
          console.warn('Cache server not available, proceeding with GitLab fetch');
        }
      } else {
        console.log('🔄 Force refresh requested, skipping cache');
      }

      setLoadingProgress({ current: 0, total: 0, stage: 'Fetching user info...', projectName: '' });
      // ... rest of the function remains the same ...
      // Step 1: Fetch user info
      const userData = await api.getCurrentUser();
      setUser(userData);
      console.log(`User Info: ${userData.name} (${userData.email})`);

      // Step 2: Get year range (UTC)
      const yearStart = new Date(Date.UTC(config.year, 0, 1, 0, 0, 0));
      const yearEnd = new Date(Date.UTC(config.year + 1, 0, 1, 0, 0, 0));
      console.log(`Stats Range: ${config.year}-01-01 to ${config.year}-12-31 (UTC: ${yearStart.toISOString()} to ${yearEnd.toISOString()})`);

      // Step 3: Get potential projects
      setLoadingProgress({ current: 0, total: 0, stage: 'Scanning project list...', projectName: '' });
      const potentialProjects = await api.getPotentialProjectsForYear(config.year);
      console.log(`Found ${potentialProjects.length} projects with activity in the last 3 years`);

      if (potentialProjects.length === 0) {
        const emptyStats = {
          commits: { total: 0, averagePerDay: 0, dailyData: {}, monthlyData: {}, mostActiveMonth: { month: `${config.year}-01`, count: 0 } },
          mergeRequests: { total: 0, merged: 0, mergeRate: 0 },
          projects: { totalProjects: 0, mostActiveProject: null, projectCommits: {} },
          achievements: [],
          activity: { mostActiveWeekday: { day: 'None', count: 0 } }
        };
        setStats(emptyStats);
        setProjects([]);
        setLoading(false);
        return;
      }

      // Step 4: Batch fetch data
      setLoadingProgress({ current: 0, total: potentialProjects.length, stage: 'Fetching project data...' });

      const projectResults = await api.batchGetProjectsData(
        potentialProjects,
        yearStart,
        yearEnd,
        userData,
        3,
        (current, total, projectName) => {
          setLoadingProgress({ current, total, stage: 'Fetching project data...', projectName });
        }
      );

      // Step 5: Process results
      const activeProjects = projectResults.filter(r => r.hasUserActivity);
      console.log(`${activeProjects.length} projects have contributions from this user`);

      let allUserCommits = [];
      let allUserMRs = [];
      const projectCommits = {};

      activeProjects.forEach(result => {
        const projectCommitsWithMeta = result.commits.map(commit => ({
          ...commit,
          project_id: result.project.id,
          project_name: result.project.name
        }));
        allUserCommits = [...allUserCommits, ...projectCommitsWithMeta];

        const projectMRsWithMeta = result.mergeRequests.map(mr => ({
          ...mr,
          project_id: result.project.id,
          project_name: result.project.name
        }));
        allUserMRs = [...allUserMRs, ...projectMRsWithMeta];

        projectCommits[result.project.id] = result.commits.length;
      });

      console.log(`Fetching Completed: ${allUserCommits.length} commits, ${allUserMRs.length} MRs`);

      // Step 6: Calculate stats
      setLoadingProgress({ current: 0, total: 0, stage: 'Generating stats report...', projectName: '' });

      const yearlyStats = calculateYearlyStats(
        allUserCommits,
        allUserMRs,
        activeProjects.map(r => r.project),
        config.year
      );

      yearlyStats.projects.projectCommits = projectCommits;

      setStats(yearlyStats);
      const activeProjectsData = activeProjects.map(r => r.project);
      setProjects(activeProjectsData);

      // Step 7: Save to Cache
      try {
        await fetch(`${BACKEND_URL}/api/cache`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tokenHash,
            year: config.year,
            data: {
              stats: yearlyStats,
              projects: activeProjectsData,
              user: userData,
              timezoneOffset: parseInt(import.meta.env.VITE_GITLAB_TIMEZONE_OFFSET || '0')
            }
          })
        });
        console.log('✅ Stats saved to local cache');
      } catch (cacheErr) {
        console.warn('Failed to save to cache');
      }

    } catch (err) {
      console.error('Failed to fetch data:', err);
      setError(err.message || 'Failed to fetch data. Please check your token and API URL.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfigSubmit = (newConfig) => {
    setConfig(newConfig);
    setUser(null);
    setStats(null);
    setError(null);
  };

  const handleRetry = () => {
    setConfig(null);
    setUser(null);
    setStats(null);
    setError(null);
  };

  const handleShare = async () => {
    if (dashboardRef.current === null) return;

    setSharing(true);
    try {
      // Small delay to ensure all animations are finished
      await new Promise(resolve => setTimeout(resolve, 800));

      const dataUrl = await toPng(dashboardRef.current, {
        cacheBust: true,
        backgroundColor: '#0d1117', // Match bg-bg-primary
        width: 1200, // Force a consistent width to prevent clipping
        style: {
          padding: '40px',
          width: '1200px',
          margin: '0',
          borderRadius: '0'
        }
      });

      const link = document.createElement('a');
      link.download = `gitlab-wrapped-${user?.username || 'user'}-${config.year}.png`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('Failed to generate image:', err);
    } finally {
      setSharing(false);
    }
  };

  if (!config) {
    return <TokenInput onSubmit={handleConfigSubmit} isLoading={loading} />;
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-bg-primary">
        <div className="card max-w-md w-full text-center animate-fade-in">
          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/10 flex items-center justify-center">
            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-text-primary mb-2">Error</h2>
          <p className="text-text-muted mb-6 text-sm">{error}</p>
          <button
            onClick={handleRetry}
            className="btn-primary w-full py-3 px-6 rounded-lg font-medium text-white"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // If we have config but no data yet, we must be loading
  if (loading || !stats || !user) {
    const progressPercent = loadingProgress.total > 0
      ? Math.round((loadingProgress.current / loadingProgress.total) * 100)
      : 0;

    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-bg-primary">
        <div className="card max-w-md w-full text-center animate-fade-in">
          <div className="relative inline-flex items-center justify-center mb-6">
            <div className="w-16 h-16 border-4 border-border rounded-full"></div>
            <div className="absolute w-16 h-16 border-4 border-t-accent-primary border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
          </div>
          <h2 className="text-lg font-semibold text-text-primary mb-2">Fetching Data...</h2>
          <p className="text-text-muted text-sm mb-4">
            {loadingProgress.stage || 'Preparing to fetch...'}
          </p>
          {loadingProgress.projectName && (
            <p className="text-accent-primary text-sm font-medium mb-4 animate-pulse truncate px-4">
              Scanning: {loadingProgress.projectName}
            </p>
          )}
          {loadingProgress.total > 0 && (
            <div className="space-y-2">
              <div className="w-full bg-bg-tertiary rounded-full h-2">
                <div
                  className="bg-accent-primary h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                ></div>
              </div>
              <p className="text-xs text-text-muted">
                {loadingProgress.current} / {loadingProgress.total} Projects
              </p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Final state: Display statistics
  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        <div className="flex items-center justify-between animate-fade-in">
          <div className="flex items-center gap-4">
            <button
              onClick={handleRetry}
              className="flex items-center gap-2 text-text-muted hover:text-text-primary transition-colors text-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              <span>Back</span>
            </button>

            <button
              onClick={() => fetchData(true)}
              disabled={loading}
              className={`flex items-center gap-2 text-text-muted hover:text-text-primary transition-colors text-sm ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
              title="Force Refresh Data"
            >
              <svg className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>{loading ? 'Refreshing...' : 'Refresh'}</span>
            </button>

            <button
              onClick={handleShare}
              disabled={sharing}
              className={`flex items-center gap-2 text-text-muted hover:text-text-primary transition-colors text-sm ${sharing ? 'opacity-50 cursor-not-allowed' : ''}`}
              title="Share as Image"
            >
              <svg className={`w-4 h-4 ${sharing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
              </svg>
              <span>{sharing ? 'Generating...' : 'Share'}</span>
            </button>

            <button
              onClick={() => setPrivacyMode(!privacyMode)}
              className={`flex items-center gap-2 transition-colors text-sm ${privacyMode ? 'text-accent-primary' : 'text-text-muted hover:text-text-primary'}`}
              title={privacyMode ? 'Disable Privacy Mode' : 'Enable Privacy Mode (Blur Projects)'}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {privacyMode ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                )}
                {!privacyMode && <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />}
              </svg>
              <span>Privacy</span>
            </button>
            <div className="flex items-center gap-2 text-sm text-text-muted">
              <span className="text-xs uppercase tracking-widest opacity-70">Themes</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h16M4 12h16M4 17h16" />
              </svg>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                className="input-field select-plain text-xs py-1.5"
                title="Theme"
              >
                <option value="default">Default</option>
                <option value="retro">Retro Web</option>
                <option value="terminal">Terminal</option>
                <option value="blueprint">Blueprint</option>
                <option value="industrial">Industrial</option>
                <option value="pixel">Pixel CRT</option>
                <option value="circuit">Circuit Board</option>
                <option value="dashboard">Instrument Panel</option>
                <option value="mission">Mission Control</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-accent-primary flex items-center justify-center overflow-hidden border border-border">
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.name}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = '';
                    e.target.parentElement.innerHTML = `<span class="text-sm font-medium text-white">${user.name?.charAt(0).toUpperCase() || 'U'}</span>`;
                  }}
                />
              ) : (
                <span className="text-sm font-medium text-white">
                  {user.name?.charAt(0).toUpperCase() || 'U'}
                </span>
              )}
            </div>
            <div className="text-right">
              <div className="text-text-primary font-medium text-sm">{user.name}</div>
              <div className="text-xs text-text-muted">@{user.username}</div>
            </div>
          </div>
        </div>

        <div ref={dashboardRef} className="space-y-6 animate-fade-in bg-bg-primary p-1">
          <StatsOverview stats={stats} user={user} year={config.year} baseUrl={config.baseUrl} />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <CommitChart monthlyData={stats.commits.monthlyData} year={config.year} />
            <PeakHoursChart hourlyData={stats.activity.hourlyData} />
          </div>

          <ActivityHeatmap dailyData={stats.commits.dailyData} year={config.year} />

          <ProjectList
            projects={projects || []}
            projectCommits={stats.projects.projectCommits}
            privacyMode={privacyMode}
          />

          <div className="text-center py-8">
            <p className="text-text-muted text-sm">
              Thanks for your contributions in <span className="text-accent-secondary font-medium">{config.year}</span>!
            </p>
            <p className="text-text-muted text-xs mt-2">
              GitLab Wrapped
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GitLabWrapped;
