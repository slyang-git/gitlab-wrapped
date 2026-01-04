import React, { useState } from 'react';

const TokenInput = ({ onSubmit, isLoading }) => {
  const [baseUrl, setBaseUrl] = useState(import.meta.env.VITE_GITLAB_BASE_URL || '');
  const [token, setToken] = useState('');
  const [year, setYear] = useState(new Date().getFullYear() - 1);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (token.trim() && baseUrl.trim()) {
      onSubmit({ baseUrl: baseUrl.trim(), token: token.trim(), year: parseInt(year) });
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-bg-primary">
      <div className="w-full max-w-md animate-fade-in">
        <div className="card">
          {/* Logo and Title */}
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-accent-primary mb-4">
              <svg className="w-8 h-8 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M22.65 14.39L12 22.13 1.35 14.39a.84.84 0 0 1-.3-.94l1.22-3.78 2.44-7.51A.42.42 0 0 1 4.82 2a.43.43 0 0 1 .58 0 .42.42 0 0 1 .11.18l2.44 7.49h8.1l2.44-7.51A.42.42 0 0 1 18.6 2a.43.43 0 0 1 .58 0 .42.42 0 0 1 .11.18l2.44 7.51L23 13.45a.84.84 0 0 1-.35.94z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-text-primary mb-2">
              GitLab Wrapped
            </h1>
            <p className="text-text-muted text-sm">
              View your annual code contribution statistics
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* API Address Input */}
            <div>
              <label htmlFor="baseUrl" className="block text-sm font-medium text-text-secondary mb-2">
                GitLab API URL
              </label>
              <input
                type="text"
                id="baseUrl"
                value={baseUrl}
                onChange={(e) => setBaseUrl(e.target.value)}
                className="input-field w-full px-4 py-3 rounded-lg text-sm"
                placeholder="https://git.example.com/api/v3"
                required
              />
            </div>

            {/* Token Input */}
            <div>
              <label htmlFor="token" className="block text-sm font-medium text-text-secondary mb-2">
                Private Token
              </label>
              <input
                type="password"
                id="token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="input-field w-full px-4 py-3 rounded-lg text-sm"
                placeholder="Enter your GitLab private token"
                required
              />
              <p className="text-xs text-text-muted mt-2">
                Generate a personal access token in GitLab settings
              </p>
            </div>

            {/* Year Selection */}
            <div>
              <label htmlFor="year" className="block text-sm font-medium text-text-secondary mb-2">
                Statistics Year
              </label>
              <div className="relative">
                <select
                  id="year"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="input-field w-full px-4 py-3 rounded-lg appearance-none cursor-pointer text-sm"
                >
                  {Array.from({ length: new Date().getFullYear() - 2014 + 1 }, (_, i) => {
                    const yearOption = new Date().getFullYear() - i;
                    return (
                      <option key={yearOption} value={yearOption}>
                        {yearOption}
                      </option>
                    );
                  })}
                </select>
                <div className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-text-muted">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || !token.trim() || !baseUrl.trim()}
              className="btn-primary w-full py-3 px-4 rounded-lg font-medium text-white text-sm"
            >
              {isLoading ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Loading data...</span>
                </div>
              ) : (
                <span>Generate Stats</span>
              )}
            </button>
          </form>

          {/* Security Notice */}
          <div className="mt-6 pt-5 border-t border-border-subtle text-center">
            <p className="text-xs text-text-muted flex items-center justify-center gap-1.5">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
              <span>Tokens are only used for this session and are not stored</span>
            </p>
          </div>
        </div>

        {/* Footer Info */}
        <div className="text-center mt-6 text-xs text-text-muted">
          <p>GitLab Wrapped</p>
        </div>
      </div>
    </div>
  );
};

export default TokenInput;