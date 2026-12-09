import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/github-files/route";
import { resetGithubTreeCache } from "@/lib/github-cache";
import {
  DEFAULT_RATE_LIMIT_MAX_REQUESTS,
  resetGithubFilesRateLimit,
} from "@/lib/rate-limit";
import { parseGithubRepoUrl } from "@/lib/schemas";

function createRepoRequest(body: unknown, ip = "198.51.100.10"): Request {
  return new Request("http://localhost:3000/api/github-files", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

describe("parseGithubRepoUrl", () => {
  it("parses valid GitHub repo URLs and strips trailing slashes and .git", () => {
    expect(parseGithubRepoUrl("https://github.com/owner/repo")).toEqual({
      owner: "owner",
      repo: "repo",
    });
    expect(parseGithubRepoUrl("https://github.com/owner/repo/")).toEqual({
      owner: "owner",
      repo: "repo",
    });
    expect(parseGithubRepoUrl("https://github.com/owner/repo.git/")).toEqual({
      owner: "owner",
      repo: "repo",
    });
  });

  it("rejects non-GitHub, HTTP, path-traversal, and deep URLs", () => {
    const badUrls = [
      "http://github.com/owner/repo",
      "http://localhost:3000/owner/repo",
      "https://evil.com/owner/repo",
      "https://github.com/owner",
      "https://github.com/owner/repo/blob/main/index.ts",
      "https://github.com/owner/..",
      "https://user:pass@github.com/owner/repo",
      "https://github.com/owner/repo?tab=readme",
    ];

    for (const url of badUrls) {
      expect(parseGithubRepoUrl(url)).toBeNull();
    }
  });
});

describe("POST /api/github-files", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetGithubFilesRateLimit();
    resetGithubTreeCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("fetches repo metadata & tree, filters auditable files, and caps at 150", async () => {
    const manyTsFiles = Array.from({ length: 160 }, (_, idx) => ({
      path: `src/file-${idx}.ts`,
      type: "blob",
    }));

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ default_branch: "main" }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            tree: [
              { path: "src", type: "tree" },
              { path: "node_modules/pkg/index.js", type: "blob" },
              { path: ".next/server/app.js", type: "blob" },
              { path: "package-lock.json", type: "blob" },
              { path: "README.md", type: "blob" },
              { path: "logo.png", type: "blob" },
              { path: "db/schema.sql", type: "blob" },
              { path: "styles/app.css", type: "blob" },
              ...manyTsFiles,
            ],
          }),
          { status: 200 }
        )
      );
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(
      createRepoRequest({
        repoUrl: "https://github.com/abhishek-nine/sentineldev.git/",
      })
    );

    expect(response.status).toBe(200);
    const json = (await response.json()) as {
      owner: string;
      repo: string;
      branch: string;
      files: string[];
    };

    expect(json.owner).toBe("abhishek-nine");
    expect(json.repo).toBe("sentineldev");
    expect(json.branch).toBe("main");
    expect(json.files).toHaveLength(150);
    expect(json.files).toContain("db/schema.sql");
    expect(json.files).toContain("styles/app.css");
    expect(json.files).not.toContain("node_modules/pkg/index.js");
    expect(json.files).not.toContain(".next/server/app.js");
    expect(json.files).not.toContain("package-lock.json");
    expect(json.files).not.toContain("README.md");

    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      "https://api.github.com/repos/abhishek-nine/sentineldev",
      expect.objectContaining({
        headers: expect.objectContaining({ "User-Agent": "SentinelDev" }),
      })
    );
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "https://api.github.com/repos/abhishek-nine/sentineldev/git/trees/main?recursive=1",
      expect.objectContaining({
        headers: expect.objectContaining({ "User-Agent": "SentinelDev" }),
      })
    );
  });

  it("returns 400 for invalid or malicious repository URLs without calling fetch", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(
      createRepoRequest({
        repoUrl: "http://169.254.169.254/latest/meta-data",
      })
    );

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns 404 when the GitHub repository is not found or private", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("Not Found", { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(
      createRepoRequest({
        repoUrl: "https://github.com/missing-owner/missing-repo",
      })
    );

    expect(response.status).toBe(404);
    const json = (await response.json()) as { error: string };
    expect(json.error).toMatch(/not found|private/i);
  });

  it("returns 403/429 cleanly when GitHub API rate limit is exceeded", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("API rate limit exceeded", { status: 403 }));
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(
      createRepoRequest({
        repoUrl: "https://github.com/owner/repo",
      })
    );

    expect(response.status).toBe(403);
    const json = (await response.json()) as { error: string };
    expect(json.error).toMatch(/rate limit/i);
  });

  it("returns 429 when client exceeds the per-minute route rate limit", async () => {
    for (let i = 0; i < DEFAULT_RATE_LIMIT_MAX_REQUESTS; i += 1) {
      const res = await POST(
        createRepoRequest({ repoUrl: "http://invalid" }, "198.51.100.77")
      );
      expect(res.status).toBe(400);
    }

    const blocked = await POST(
      createRepoRequest(
        { repoUrl: "https://github.com/owner/repo" },
        "198.51.100.77"
      )
    );
    expect(blocked.status).toBe(429);
  });

  it("returns 504 when the GitHub API request times out", async () => {
    const abortError = new Error("Aborted");
    abortError.name = "AbortError";
    const fetchMock = vi.fn().mockRejectedValueOnce(abortError);
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(
      createRepoRequest({ repoUrl: "https://github.com/owner/repo" })
    );

    expect(response.status).toBe(504);
    const json = (await response.json()) as { error: string };
    expect(json.error).toMatch(/timed out/i);
  });

  it("serves repeated requests for the same repo from the 60s cache without extra fetches", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ default_branch: "main" }), { status: 200 })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            tree: [{ path: "src/index.ts", type: "blob" }],
          }),
          { status: 200 }
        )
      );
    vi.stubGlobal("fetch", fetchMock);

    const firstRes = await POST(
      createRepoRequest({ repoUrl: "https://github.com/cached/repo" })
    );
    expect(firstRes.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const secondRes = await POST(
      createRepoRequest({ repoUrl: "https://github.com/cached/repo/" })
    );
    expect(secondRes.status).toBe(200);
    expect(await secondRes.json()).toEqual({
      owner: "cached",
      repo: "repo",
      branch: "main",
      files: ["src/index.ts"],
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
