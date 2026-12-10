const GITHUB_API_BASE = 'https://api.github.com';

/**
 * Parses either "owner/repo" or "https://github.com/owner/repo" into { owner, repo }.
 */
export function parseGitHubRepoInput(input) {
  const trimmed = String(input || '').trim().replace(/\.git$/i, '').replace(/\/+$/, '');
  if (!trimmed) {
    return { valid: false, error: 'Please enter a GitHub repository (e.g. facebook/react).' };
  }

  let normalized = trimmed;
  const urlMatch = trimmed.match(/^https?:\/\/github\.com\/([^/]+)\/([^/]+)$/i);
  if (urlMatch) {
    normalized = `${urlMatch[1]}/${urlMatch[2]}`;
  }

  const parts = normalized.split('/');
  if (parts.length !== 2 || !parts[0] || !parts[1] || /\s/.test(normalized)) {
    return {
      valid: false,
      error: 'Use "owner/repo" format (e.g. facebook/react) or a valid GitHub URL.'
    };
  }

  return {
    valid: true,
    owner: parts[0],
    repo: parts[1],
    fullName: `${parts[0]}/${parts[1]}`
  };
}

/**
 * Fetches repository metadata and recent commits from GitHub REST API.
 */
export async function fetchGitHubProjectData(repoInput, signal) {
  const parsed = parseGitHubRepoInput(repoInput);
  if (!parsed.valid) {
    throw new Error(parsed.error);
  }

  const { owner, repo } = parsed;
  const repoUrl = `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const commitsUrl = `${repoUrl}/commits?per_page=5`;

  const repoRes = await fetch(repoUrl, {
    headers: { Accept: 'application/vnd.github+json' },
    signal
  });

  if (!repoRes.ok) {
    if (repoRes.status === 404) {
      throw new Error(`Repository "${parsed.fullName}" was not found on GitHub.`);
    }
    if (repoRes.status === 403) {
      throw new Error('GitHub API rate limit exceeded. Please try again shortly.');
    }
    throw new Error(`GitHub API error (HTTP ${repoRes.status}).`);
  }

  const repoData = await repoRes.json();

  let commits = [];
  try {
    const commitsRes = await fetch(commitsUrl, {
      headers: { Accept: 'application/vnd.github+json' },
      signal
    });
    if (commitsRes.ok) {
      const commitsJson = await commitsRes.json();
      if (Array.isArray(commitsJson)) {
        commits = commitsJson.map((item) => ({
          sha: String(item.sha || '').slice(0, 7),
          message: item.commit?.message?.split('\n')[0] || 'Commit update',
          author: item.commit?.author?.name || item.author?.login || 'Contributor',
          date: item.commit?.author?.date || '',
          url: item.html_url || ''
        }));
      }
    }
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    commits = [];
  }

  return {
    fullName: repoData.full_name || parsed.fullName,
    description: repoData.description || 'No repository description provided.',
    stars: repoData.stargazers_count ?? 0,
    forks: repoData.forks_count ?? 0,
    openIssues: repoData.open_issues_count ?? 0,
    language: repoData.language || 'Unknown',
    htmlUrl: repoData.html_url || `https://github.com/${parsed.fullName}`,
    updatedAt: repoData.updated_at || '',
    commits
  };
}
