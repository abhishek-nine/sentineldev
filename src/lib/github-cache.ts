import {
  REPO_TREE_CACHE_MAX_ENTRIES,
  REPO_TREE_CACHE_TTL_MS,
} from "@/lib/constants";
import type { GithubFilesResponse } from "@/types/audit";

export { REPO_TREE_CACHE_MAX_ENTRIES, REPO_TREE_CACHE_TTL_MS };

interface CachedRepoTreeEntry {
  data: GithubFilesResponse;
  expiresAt: number;
}

const repoTreeCache = new Map<string, CachedRepoTreeEntry>();

function buildCacheKey(owner: string, repo: string): string {
  return `${owner.toLowerCase()}/${repo.toLowerCase()}`;
}

function pruneExpiredEntries(now: number): void {
  for (const [key, entry] of repoTreeCache.entries()) {
    if (now >= entry.expiresAt) {
      repoTreeCache.delete(key);
    }
  }
}

/**
 * Retrieves a cached GitHub repository file tree if present and unexpired.
 */
export function getCachedGithubTree(
  owner: string,
  repo: string,
  now: number = Date.now()
): GithubFilesResponse | null {
  const key = buildCacheKey(owner, repo);
  const entry = repoTreeCache.get(key);

  if (!entry) {
    return null;
  }

  if (now >= entry.expiresAt) {
    repoTreeCache.delete(key);
    return null;
  }

  // Refresh LRU order on cache hit.
  repoTreeCache.delete(key);
  repoTreeCache.set(key, entry);
  return entry.data;
}

/**
 * Stores a validated GitHub repository file tree with a 60-second TTL and
 * bounded capacity of 50 repositories.
 */
export function setCachedGithubTree(
  owner: string,
  repo: string,
  data: GithubFilesResponse,
  now: number = Date.now()
): void {
  pruneExpiredEntries(now);
  const key = buildCacheKey(owner, repo);

  if (repoTreeCache.has(key)) {
    repoTreeCache.delete(key);
  }

  while (repoTreeCache.size >= REPO_TREE_CACHE_MAX_ENTRIES) {
    const oldestKey = repoTreeCache.keys().next().value;
    if (oldestKey === undefined) {
      break;
    }
    repoTreeCache.delete(oldestKey);
  }

  repoTreeCache.set(key, {
    data,
    expiresAt: now + REPO_TREE_CACHE_TTL_MS,
  });
}

/**
 * Clears all cached repository file trees (intended for unit testing).
 */
export function resetGithubTreeCache(): void {
  repoTreeCache.clear();
}
