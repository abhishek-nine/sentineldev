"use client";

import { FolderSearch, Loader2 } from "lucide-react";
import type { ReactElement } from "react";
import type { GithubFilesResponse } from "@/types/audit";

export interface RepoInputPanelProps {
  githubUrl: string;
  repoContext: GithubFilesResponse | null;
  selectedFile: string;
  isFetchingFiles: boolean;
  isLoading: boolean;
  validationError: string | null;
  onGithubUrlChange: (value: string) => void;
  onFetchRepoFiles: () => void;
  onSelectRepoFile: (filePath: string) => void;
}

/**
 * GitHub repository URL input, Fetch Files action, and accessible file picker.
 */
export function RepoInputPanel({
  githubUrl,
  repoContext,
  selectedFile,
  isFetchingFiles,
  isLoading,
  validationError,
  onGithubUrlChange,
  onFetchRepoFiles,
  onSelectRepoFile,
}: RepoInputPanelProps): ReactElement {
  return (
    <div className="space-y-3 p-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id="github-url"
          name="githubUrl"
          type="url"
          value={githubUrl}
          onChange={(event) => onGithubUrlChange(event.target.value)}
          aria-describedby={
            validationError
              ? "github-url-help audit-validation-error"
              : "github-url-help"
          }
          aria-invalid={Boolean(validationError)}
          placeholder="https://github.com/vercel/next.js"
          className="min-h-11 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 font-mono text-sm text-slate-100 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        />
        <button
          type="button"
          onClick={onFetchRepoFiles}
          disabled={isFetchingFiles || isLoading}
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-100 transition-colors duration-150 hover:bg-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isFetchingFiles ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Fetching...
            </>
          ) : (
            <>
              <FolderSearch className="h-4 w-4" aria-hidden="true" />
              Fetch Files
            </>
          )}
        </button>
      </div>

      <div id="github-url-help" className="space-y-1 text-xs text-slate-300">
        <p>
          Example:{" "}
          <code className="rounded bg-slate-800 px-1.5 py-0.5 text-blue-300">
            https://github.com/vercel/next.js
          </code>
        </p>
        <p>
          Or paste a{" "}
          <code className="rounded bg-slate-800 px-1.5 py-0.5 text-blue-300">
            raw.githubusercontent.com
          </code>{" "}
          link directly.
        </p>
      </div>

      {validationError ? (
        <p
          id="audit-validation-error"
          role="alert"
          className="text-xs font-medium text-rose-300"
        >
          {validationError}
        </p>
      ) : null}

      {repoContext ? (
        <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
          {repoContext.files.length === 0 ? (
            <p className="text-xs text-amber-200">
              No auditable source files found in {repoContext.owner}/
              {repoContext.repo} ({repoContext.branch}).
            </p>
          ) : (
            <div>
              <label
                htmlFor="github-file-select"
                className="mb-1.5 block text-xs font-medium text-slate-200"
              >
                Select File to Audit ({repoContext.files.length} files in{" "}
                {repoContext.owner}/{repoContext.repo}@{repoContext.branch})
              </label>
              <select
                id="github-file-select"
                name="githubFile"
                value={selectedFile}
                onChange={(event) => onSelectRepoFile(event.target.value)}
                className="min-h-11 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
              >
                {repoContext.files.map((filePath) => (
                  <option key={filePath} value={filePath}>
                    {filePath}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
