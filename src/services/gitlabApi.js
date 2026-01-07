class GitLabAPI {
  constructor(baseUrl, privateToken) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.headers = {
      'PRIVATE-TOKEN': privateToken,
      'Content-Type': 'application/json'
    };
    console.log(`🔑 GitLabAPI initialized (Token Length: ${privateToken ? privateToken.length : 0})`);
  }

  async request(endpoint) {
    const url = `${this.baseUrl}${endpoint}`;
    console.log(`🚀 API Request: ${url}`);
    try {
      const response = await fetch(url, { headers: this.headers });

      if (!response.ok) {
        console.error(`❌ HTTP Error ${response.status} for ${url}`);
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.error(`❌ API Request Failed (${url}):`, error);
      throw error;
    }
  }

  // Get current user info
  async getCurrentUser() {
    return this.request('/user');
  }

  // Get user info by ID
  async getUser(userId) {
    return this.request(`/users/${userId}`);
  }

  // Get project list
  async getProjects(perPage = 100) {
    let allProjects = [];
    let page = 0; // Starts at 0 for API v3 compatibility
    let hasMore = true;

    while (hasMore) {
      const projects = await this.request(
        `/projects?per_page=${perPage}&page=${page}&order_by=last_activity_at`
      );

      if (projects.length === 0) {
        hasMore = false;
      } else {
        allProjects = [...allProjects, ...projects];
        if (projects.length < perPage) {
          hasMore = false;
        } else {
          page++;
          if (page > 100) {
            console.warn(`Too many project pages, stopping at page 100`);
            hasMore = false;
          }
        }
      }
    }

    return allProjects;
  }

  // Get project commits
  async getProjectCommits(projectId, since, until, perPage = 100) {
    // Remove milliseconds for better compatibility
    const formatGitLabDate = (date) => date.toISOString().replace(/\.\d{3}/, '');

    const sinceParam = since ? `&since=${encodeURIComponent(formatGitLabDate(since))}` : '';
    const untilParam = until ? `&until=${encodeURIComponent(formatGitLabDate(until))}` : '';

    let allCommits = [];
    let page = 0; // Starts at 0 for API v3 compatibility
    let hasMore = true;

    while (hasMore) {
      const commits = await this.request(
        `/projects/${projectId}/repository/commits?per_page=${perPage}&page=${page}${sinceParam}${untilParam}`
      );

      if (commits.length === 0) {
        // Diagnostic fallback if no results are returned with time parameters
        if (page === 0 && (sinceParam || untilParam)) {
          console.warn(`🔍 Project ${projectId} returned 0 with time params, checking if project has any commits...`);
          const testCommits = await this.request(`/projects/${projectId}/repository/commits?per_page=1`);
          if (testCommits.length > 0) {
            console.warn(`  ⚠️ Project ${projectId} has commits, but filtering by date returned empty. Check server time format.`);
          } else {
            console.log(`  ✅ Project ${projectId} really has no commits.`);
          }
        }
        hasMore = false;
      } else {
        // Manual safe-guard filtering: ensures API didn't ignore since/until
        const filteredCommits = commits.filter(commit => {
          const commitDate = new Date(commit.created_at || commit.committed_date);
          if (since && commitDate < since) return false;
          if (until && commitDate >= until) return false;
          return true;
        });

        allCommits = [...allCommits, ...filteredCommits];

        // Check if we should continue to next page
        // If we found 0 filtered commits but the API returned objects, it means we've hit older history
        if (since && commits.length > 0) {
          const oldestCommit = commits[commits.length - 1];
          const oldestDate = new Date(oldestCommit.created_at || oldestCommit.committed_date);
          if (oldestDate < since) {
            hasMore = false;
            break;
          }
        }

        if (commits.length < perPage) {
          hasMore = false;
        } else {
          page++;
          if (page > 100) {
            hasMore = false;
          }
        }
      }
    }

    return allCommits;
  }

  // Get project merge requests
  async getProjectMergeRequests(projectId, state = 'all', perPage = 100) {
    let allMRs = [];
    let page = 0; // Starts at 0 for API v3 compatibility
    let hasMore = true;

    while (hasMore) {
      const mrs = await this.request(
        `/projects/${projectId}/merge_requests?per_page=${perPage}&page=${page}&state=${state}`
      );

      if (mrs.length === 0) {
        hasMore = false;
      } else {
        allMRs = [...allMRs, ...mrs];
        if (mrs.length < perPage) {
          hasMore = false;
        } else {
          page++;
          if (page > 50) {
            hasMore = false;
          }
        }
      }
    }

    return allMRs;
  }

  // Get potential projects for a specific year (GitLab API v3 compatibility)
  async getPotentialProjectsForYear(year, perPage = 100) {
    const yearStart = new Date(Date.UTC(year, 0, 1));
    const yearEnd = new Date(Date.UTC(year, 11, 31, 23, 59, 59));
    let allProjects = [];

    // Method 1: All accessible projects
    console.log('📂 Fetching membership projects...');
    let page = 0; // Starts at 0 for API v3 compatibility
    let hasMore = true;
    let consecutiveOldProjects = 0;

    while (hasMore) {
      try {
        const projects = await this.request(
          `/projects?per_page=${perPage}&page=${page}&order_by=last_activity_at&sort=desc`
        );

        if (projects.length === 0) {
          hasMore = false;
        } else {
          // Filter projects that COULD have activity in the target year
          const potentialProjects = projects.filter(project => {
            const lastActivity = new Date(project.last_activity_at);
            const createdAt = new Date(project.created_at);

            // Project must have been active SINCE the target year started
            // AND created BEFORE the target year ended
            return lastActivity >= yearStart && createdAt <= yearEnd;
          });

          allProjects = [...allProjects, ...potentialProjects];

          // Check if we can stop scanning further pages
          // Since we are sorted by last_activity_at desc, once we hit projects 
          // active BEFORE the target year, all subsequent projects will also be older.
          const oldestInBatch = new Date(projects[projects.length - 1].last_activity_at);
          if (oldestInBatch < yearStart) {
            console.log(`⏱️  Optimization: Stopping scan as activity date (${oldestInBatch.toISOString().split('T')[0]}) is before target year ${year}`);
            hasMore = false;
          }

          if (projects.length < perPage) {
            hasMore = false;
          } else {
            page++;
            if (page > 100) {
              hasMore = false;
            }
          }
        }
      } catch (error) {
        console.warn('Failed to fetch membership projects:', error.message);
        hasMore = false;
      }
    }

    console.log(`  Membership projects: ${allProjects.length}`);

    // Method 2: Owned projects (/projects/owned for API v3)
    console.log('📂 Fetching owned projects...');
    page = 0; // Starts at 0 for API v3 compatibility
    hasMore = true;

    while (hasMore) {
      try {
        const ownedProjects = await this.request(
          `/projects/owned?per_page=${perPage}&page=${page}&order_by=last_activity_at&sort=desc`
        );

        if (ownedProjects.length === 0) {
          hasMore = false;
        } else {
          const potentialOwned = ownedProjects.filter(project => {
            const lastActivity = new Date(project.last_activity_at);
            const createdAt = new Date(project.created_at);
            return lastActivity >= yearStart && createdAt <= yearEnd;
          });

          allProjects = [...allProjects, ...potentialOwned];

          const oldestInBatch = new Date(ownedProjects[ownedProjects.length - 1].last_activity_at);
          if (oldestInBatch < yearStart) {
            hasMore = false;
          }

          if (ownedProjects.length < perPage) {
            hasMore = false;
          } else {
            page++;
            if (page > 50) {
              hasMore = false;
            }
          }
        }
      } catch (error) {
        console.warn('Failed to fetch owned projects (endpoint might not be supported):', error.message);
        hasMore = false;
      }
    }

    // Deduplicate by project ID
    const uniqueProjects = Array.from(
      new Map(allProjects.map(p => [p.id, p])).values()
    );

    console.log(`📂 Found ${uniqueProjects.length} unique projects`);

    // Debug for specific project if needed
    const hawkEye = uniqueProjects.find(p => p.name && p.name.toLowerCase().includes('hawk'));
    if (hawkEye) {
      console.log(`  ✅ Found project: ${hawkEye.name} (${hawkEye.path_with_namespace})`);
    }

    return uniqueProjects;
  }

  // User matching helper
  isUserCommit(commit, userData) {
    const authorEmail = commit.author_email ? commit.author_email.toLowerCase() : '';
    const authorName = commit.author_name ? commit.author_name.toLowerCase() : '';
    const committerEmail = commit.committer_email ? commit.committer_email.toLowerCase() : '';
    const committerName = commit.committer_name ? commit.committer_name.toLowerCase() : '';

    const userEmail = userData.email ? userData.email.toLowerCase() : '';
    const secondaryEmailsStr = import.meta.env.VITE_GITLAB_SECONDARY_EMAILS || '';
    const secondaryEmails = secondaryEmailsStr.split(',').map(e => e.trim().toLowerCase()).filter(e => e);

    const userName = userData.name ? userData.name.toLowerCase() : '';
    const userUsername = userData.username ? userData.username.toLowerCase() : '';

    return authorEmail === userEmail ||
      secondaryEmails.includes(authorEmail) ||
      authorName === userName ||
      authorName === userUsername ||
      committerEmail === userEmail ||
      secondaryEmails.includes(committerEmail) ||
      committerName === userName ||
      committerName === userUsername ||
      (userEmail && authorEmail.includes(userEmail.split('@')[0])) ||
      (userEmail && committerEmail.includes(userEmail.split('@')[0]));
  }

  // Optimized project data retrieval (commits + MRs)
  async getProjectData(projectId, yearStart, yearEnd, userData, projectName = '') {
    try {
      const commits = await this.getProjectCommits(projectId, yearStart, yearEnd);

      const isHawkEye = projectName.toLowerCase().includes('hawk');
      if (isHawkEye) {
        console.log(`🔍 Debug hawk-eye-rs (ID: ${projectId}):`);
        console.log(`  Fetched ${commits.length} commits`);
        if (commits.length > 0) {
          console.log(`  Sample commit:`, {
            author_name: commits[0].author_name,
            author_email: commits[0].author_email,
            created_at: commits[0].created_at
          });
        }
      }

      const userCommits = commits.filter(commit => this.isUserCommit(commit, userData));

      if (isHawkEye) {
        console.log(`  Matched user commits: ${userCommits.length}`);
      }

      if (userCommits.length === 0) {
        return { commits: [], mergeRequests: [], hasUserActivity: false };
      }

      const allMRs = await this.getProjectMergeRequests(projectId, 'all');
      const yearMRs = allMRs.filter(mr => {
        const mrDate = new Date(mr.created_at);
        return mrDate >= yearStart && mrDate < yearEnd;
      });
      const userMRs = yearMRs.filter(mr => mr.author && mr.author.id === userData.id);

      return {
        commits: userCommits,
        mergeRequests: userMRs,
        hasUserActivity: true
      };
    } catch (error) {
      console.warn(`Failed to fetch data for project ${projectId}:`, error.message);
      return { commits: [], mergeRequests: [], hasUserActivity: false };
    }
  }

  // Batch fetch projects data with controlled concurrency
  async batchGetProjectsData(projects, yearStart, yearEnd, userData, concurrency = 3, onProgress = null) {
    const results = [];
    const total = projects.length;

    for (let i = 0; i < projects.length; i += concurrency) {
      const batch = projects.slice(i, i + concurrency);

      const batchPromises = batch.map(project =>
        this.getProjectData(project.id, yearStart, yearEnd, userData, project.name || '')
          .then(data => ({
            project,
            ...data
          }))
      );

      const batchResults = await Promise.all(batchPromises);
      results.push(...batchResults);

      if (onProgress) {
        const lastProjectName = batch[batch.length - 1]?.name || '';
        onProgress(Math.min(i + concurrency, total), total, lastProjectName);
      }

      if (i + concurrency < projects.length) {
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }

    return results;
  }
}

export default GitLabAPI;
