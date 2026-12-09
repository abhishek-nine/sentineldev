"use client";

import {
  memo,
  useCallback,
  useMemo,
  useState,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import { AuditFormControls } from "@/components/AuditFormControls";
import {
  AuditEditorToolbar,
  AuditFormModeHeader,
} from "@/components/AuditFormHeader";
import { CodeEditorPane } from "@/components/CodeEditorPane";
import { RepoInputPanel } from "@/components/RepoInputPanel";
import { MAX_CODE_LENGTH, MAX_VISIBLE_GUTTER_LINES } from "@/lib/constants";
import type {
  AuditInputMode,
  GithubFilesResponse,
  SupportedLanguage,
  SupportedTestFramework,
} from "@/types/audit";

export type { AuditInputMode };

export interface AuditFormProps {
  inputMode: AuditInputMode;
  code: string;
  githubUrl: string;
  repoContext: GithubFilesResponse | null;
  selectedFile: string;
  isFetchingFiles: boolean;
  language: SupportedLanguage;
  testFramework: SupportedTestFramework;
  isLoading: boolean;
  validationError: string | null;
  submitButtonRef?: RefObject<HTMLButtonElement | null>;
  onInputModeChange: (mode: AuditInputMode) => void;
  onCodeChange: (value: string) => void;
  onDropCodeFile: (content: string, filename: string) => void;
  onDropError: (message: string) => void;
  onGithubUrlChange: (value: string) => void;
  onFetchRepoFiles: () => void;
  onSelectRepoFile: (filePath: string) => void;
  onLanguageChange: (value: SupportedLanguage) => void;
  onTestFrameworkChange: (value: SupportedTestFramework) => void;
  onLoadSample: () => void;
  onClear: () => void;
  onClearError: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}

/**
 * Source input panel combining the Paste Code / GitHub Repo toggle,
 * editor/repo panes, language/framework selectors, and Audit Code button.
 */
export const AuditForm = memo(function AuditForm({
  inputMode,
  code,
  githubUrl,
  repoContext,
  selectedFile,
  isFetchingFiles,
  language,
  testFramework,
  isLoading,
  validationError,
  submitButtonRef,
  onInputModeChange,
  onCodeChange,
  onDropCodeFile,
  onDropError,
  onGithubUrlChange,
  onFetchRepoFiles,
  onSelectRepoFile,
  onLanguageChange,
  onTestFrameworkChange,
  onLoadSample,
  onClear,
  onClearError,
  onSubmit,
}: AuditFormProps) {
  const [isDragging, setIsDragging] = useState(false);

  const { lineNumbers, hasOverflowLines } = useMemo(() => {
    const count = Math.max(1, code.split("\n").length);
    const visibleCount = Math.min(count, MAX_VISIBLE_GUTTER_LINES);
    return {
      lineNumbers: Array.from({ length: visibleCount }, (_, idx) => idx + 1),
      hasOverflowLines: count > MAX_VISIBLE_GUTTER_LINES,
    };
  }, [code]);

  const handleFormKeyDown = useCallback(
    (event: KeyboardEvent<HTMLFormElement>): void => {
      if (event.key === "Escape" && validationError) {
        onClearError();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        if (!isLoading && !isFetchingFiles) {
          event.currentTarget.requestSubmit();
        }
      }
    },
    [validationError, onClearError, isLoading, isFetchingFiles]
  );

  const handleDragOver = useCallback(
    (event: DragEvent<HTMLDivElement>): void => {
      event.preventDefault();
      if (!isDragging) setIsDragging(true);
    },
    [isDragging]
  );

  const handleDragLeave = useCallback((event: DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    async (event: DragEvent<HTMLDivElement>): Promise<void> => {
      event.preventDefault();
      setIsDragging(false);
      const file = event.dataTransfer.files?.[0];
      if (!file) return;

      try {
        const content = await file.text();
        if (content.length > MAX_CODE_LENGTH) {
          onDropError(
            `Dropped file exceeds the ${MAX_CODE_LENGTH.toLocaleString()} character limit.`
          );
          return;
        }
        onDropCodeFile(content, file.name);
      } catch {
        onDropError("Could not read the dropped file.");
      }
    },
    [onDropCodeFile, onDropError]
  );

  return (
    <section
      aria-labelledby="audit-input-heading"
      className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg sm:p-6"
    >
      <AuditFormModeHeader
        inputMode={inputMode}
        onInputModeChange={onInputModeChange}
      />

      <form
        onSubmit={onSubmit}
        onKeyDown={handleFormKeyDown}
        noValidate
        className="space-y-4"
      >
        <div
          onDragOver={inputMode === "code" ? handleDragOver : undefined}
          onDragLeave={inputMode === "code" ? handleDragLeave : undefined}
          onDrop={inputMode === "code" ? handleDrop : undefined}
          className={`overflow-hidden rounded-xl border bg-slate-950 transition-colors duration-150 ${
            isDragging
              ? "border-blue-400 ring-2 ring-blue-500/30"
              : "border-slate-800"
          }`}
        >
          <AuditEditorToolbar
            inputMode={inputMode}
            codeLength={code.length}
            disabled={isLoading || isFetchingFiles}
            onLoadSample={onLoadSample}
            onClear={onClear}
          />

          {inputMode === "code" ? (
            <CodeEditorPane
              code={code}
              lineNumbers={lineNumbers}
              hasOverflowLines={hasOverflowLines}
              validationError={validationError}
              onCodeChange={onCodeChange}
            />
          ) : (
            <RepoInputPanel
              githubUrl={githubUrl}
              repoContext={repoContext}
              selectedFile={selectedFile}
              isFetchingFiles={isFetchingFiles}
              isLoading={isLoading}
              validationError={validationError}
              onGithubUrlChange={onGithubUrlChange}
              onFetchRepoFiles={onFetchRepoFiles}
              onSelectRepoFile={onSelectRepoFile}
            />
          )}
        </div>

        <AuditFormControls
          language={language}
          testFramework={testFramework}
          isLoading={isLoading}
          isFetchingFiles={isFetchingFiles}
          submitButtonRef={submitButtonRef}
          onLanguageChange={onLanguageChange}
          onTestFrameworkChange={onTestFrameworkChange}
        />
      </form>
    </section>
  );
});
