import { format, startOfYear, endOfYear, eachMonthOfInterval } from 'date-fns';

// Helper to get adjusted date with timezone offset
function getAdjustedDate(commit) {
  const dateStr = commit.created_at || commit.committed_date;
  if (!dateStr) return null;

  const date = new Date(dateStr);
  const timezoneOffset = parseInt(import.meta.env.VITE_GITLAB_TIMEZONE_OFFSET || '0');

  // Create a new date shifted by the offset hours
  const adjusted = new Date(date.getTime() + timezoneOffset * 60 * 60 * 1000);
  return {
    raw: date,
    adjusted: adjusted,
    year: adjusted.getUTCFullYear(),
    month: adjusted.getUTCMonth() + 1,
    date: adjusted.getUTCDate(),
    day: adjusted.getUTCDay(),
    hour: adjusted.getUTCHours()
  };
}

// Parse commit date (unified to UTC)
function parseCommitDate(commit) {
  const dateStr = commit.created_at || commit.committed_date;
  if (!dateStr) return null;
  return new Date(dateStr);
}

// Calculate yearly statistics
export function calculateYearlyStats(commits, mergeRequests, projects, year) {
  // Use UTC dates for range to avoid timezone issues
  const yearStart = new Date(Date.UTC(year, 0, 1, 0, 0, 0));
  const yearEnd = new Date(Date.UTC(year + 1, 0, 1, 0, 0, 0));

  console.log(`📊 Stats Range: ${yearStart.toISOString()} to ${yearEnd.toISOString()}`);

  // Filter commits for the current year
  const yearlyCommits = commits.filter(commit => {
    const commitDate = parseCommitDate(commit);
    if (!commitDate) return false;
    return commitDate >= yearStart && commitDate < yearEnd;
  });

  const yearlyMRs = mergeRequests.filter(mr => {
    const mrDate = new Date(mr.created_at);
    return mrDate >= yearStart && mrDate < yearEnd;
  });

  console.log(`📊 Filtered Commits: ${yearlyCommits.length}, MRs: ${yearlyMRs.length}`);

  return {
    commits: calculateCommitStats(yearlyCommits, year),
    mergeRequests: calculateMRStats(yearlyMRs),
    projects: calculateProjectStats(projects, yearlyCommits),
    activity: calculateActivityStats(yearlyCommits),
    achievements: calculateAchievements(yearlyCommits, yearlyMRs, projects)
  };
}

// Calculate commit statistics
function calculateCommitStats(commits, year) {
  const total = commits.length;

  // Monthly statistics
  const monthlyData = {};
  for (let month = 1; month <= 12; month++) {
    const monthKey = `${year}-${month.toString().padStart(2, '0')}`;
    monthlyData[monthKey] = 0;
  }

  // Daily statistics
  const dailyData = {};

  commits.forEach(commit => {
    const data = getAdjustedDate(commit);
    if (!data) return;

    const { year: commitYear, month: commitMonth, date: commitDateVal } = data;
    const monthKey = `${commitYear}-${commitMonth.toString().padStart(2, '0')}`;

    if (commitYear === year && monthlyData.hasOwnProperty(monthKey)) {
      monthlyData[monthKey]++;
    }

    // Daily key (Adjusted)
    const dayKey = `${commitYear}-${commitMonth.toString().padStart(2, '0')}-${commitDateVal.toString().padStart(2, '0')}`;
    dailyData[dayKey] = (dailyData[dayKey] || 0) + 1;
  });

  console.log(`📊 Monthly Stats:`, monthlyData);

  const dec12Key = `${year}-12`;
  console.log(`📊 December Stats (${dec12Key}): ${monthlyData[dec12Key]} commits`);

  const monthDistribution = {};
  commits.forEach(commit => {
    const d = parseCommitDate(commit);
    if (d) {
      const m = d.getUTCMonth() + 1;
      monthDistribution[m] = (monthDistribution[m] || 0) + 1;
    }
  });
  console.log(`📊 Month Distribution (1-12):`, monthDistribution);

  // Most active month
  const mostActiveMonth = Object.entries(monthlyData).reduce((max, [month, count]) =>
    count > max.count ? { month, count } : max,
    { month: `${year}-01`, count: 0 }
  );

  return {
    total,
    monthlyData,
    mostActiveMonth,
    dailyData,
    averagePerDay: total / 365
  };
}

// Calculate merge request statistics
function calculateMRStats(mergeRequests) {
  const total = mergeRequests.length;
  const opened = mergeRequests.filter(mr => mr.state === 'opened').length;
  const merged = mergeRequests.filter(mr => mr.state === 'merged').length;
  const closed = mergeRequests.filter(mr => mr.state === 'closed').length;

  return {
    total,
    opened,
    merged,
    closed,
    mergeRate: total > 0 ? (merged / total * 100).toFixed(1) : 0
  };
}

// Calculate project statistics
function calculateProjectStats(projects, commits) {
  const totalProjects = projects.length;

  const projectCommits = {};
  commits.forEach(commit => {
    const projectId = commit.project_id;
    if (projectId) {
      projectCommits[projectId] = (projectCommits[projectId] || 0) + 1;
    }
  });

  const mostActiveProject = Object.entries(projectCommits)
    .map(([projectId, count]) => ({
      projectId: parseInt(projectId),
      commits: count,
      project: projects.find(p => p.id === parseInt(projectId))
    }))
    .filter(item => item.project)
    .sort((a, b) => b.commits - a.commits)[0];

  return {
    totalProjects,
    projectCommits,
    mostActiveProject
  };
}

// Calculate longest streak of consecutive days with commits
function calculateStreak(dailyData) {
  const dates = Object.keys(dailyData).sort();
  if (dates.length === 0) return 0;

  let maxStreak = 0;
  let currentStreak = 0;
  let lastDate = null;

  dates.forEach(dateStr => {
    const currentDate = new Date(dateStr);

    if (lastDate) {
      const diffTime = Math.abs(currentDate - lastDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        currentStreak++;
      } else {
        currentStreak = 1;
      }
    } else {
      currentStreak = 1;
    }

    lastDate = currentDate;
    if (currentStreak > maxStreak) {
      maxStreak = currentStreak;
    }
  });

  return maxStreak;
}

// Calculate activity statistics
function calculateActivityStats(commits) {
  const weekdayData = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  const weekdayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const hourlyData = Array(24).fill(0);
  const dailyData = {};

  commits.forEach(commit => {
    const data = getAdjustedDate(commit);
    if (!data) return;

    const weekday = data.day;
    weekdayData[weekday]++;

    const hour = data.hour;
    hourlyData[hour]++;

    const dayKey = `${data.year}-${data.month.toString().padStart(2, '0')}-${data.date.toString().padStart(2, '0')}`;
    dailyData[dayKey] = (dailyData[dayKey] || 0) + 1;
  });

  const weekdayStats = Object.entries(weekdayData).map(([day, count]) => ({
    day: weekdayNames[parseInt(day)],
    count
  }));

  const mostActiveWeekday = weekdayStats.reduce((max, day) =>
    day.count > max.count ? day : max,
    { day: 'None', count: 0 }
  );

  return {
    weekdayStats,
    mostActiveWeekday,
    longestStreak: calculateStreak(dailyData),
    hourlyData
  };
}

// Calculate achievements
function calculateAchievements(commits, mergeRequests, projects) {
  const achievements = [];

  if (commits.length >= 1000) {
    achievements.push({ name: 'Code Machine', description: 'Over 1000 commits this year', icon: '🤖' });
  } else if (commits.length >= 500) {
    achievements.push({ name: 'Code Warrior', description: 'Over 500 commits this year', icon: '⚔️' });
  } else if (commits.length >= 100) {
    achievements.push({ name: 'Code Enthusiast', description: 'Over 100 commits this year', icon: '💻' });
  }

  if (projects.length >= 10) {
    achievements.push({ name: 'Polymath', description: 'Contributed to over 10 projects', icon: '🌟' });
  } else if (projects.length >= 5) {
    achievements.push({ name: 'Contributor', description: 'Contributed to over 5 projects', icon: '🎯' });
  }

  if (mergeRequests.length >= 50) {
    achievements.push({ name: 'Collaboration Expert', description: 'Created over 50 Merge Requests', icon: '🤝' });
  }

  const dailyCommits = {};
  commits.forEach(commit => {
    const commitDate = parseCommitDate(commit);
    if (!commitDate) return;
    const dayKey = format(commitDate, 'yyyy-MM-dd');
    dailyCommits[dayKey] = (dailyCommits[dayKey] || 0) + 1;
  });

  const commitDays = Object.keys(dailyCommits).length;
  if (commitDays >= 200) {
    achievements.push({ name: 'Relentless', description: 'Committed on over 200 days', icon: '🔥' });
  }

  return achievements;
}

// Format large numbers
export function formatNumber(num) {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + 'M';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + 'K';
  }
  return num.toString();
}
