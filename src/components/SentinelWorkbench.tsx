"use client";

import type { ReactElement } from "react";
import { AuditForm } from "@/components/AuditForm";
import { AuditResults } from "@/components/AuditResults";
import { useSentinelWorkbench } from "@/lib/use-sentinel-workbench";

/**
 * Interactive SentinelDev workbench layout wiring the source input panel
 * and audit results dashboard.
 */
export function SentinelWorkbench(): ReactElement {
  const workbench = useSentinelWorkbench();

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
      <div className="min-w-0 lg:col-span-5">
        <AuditForm
          inputMode={workbench.inputMode}
          code={workbench.code}
          githubUrl={workbench.githubUrl}
          repoContext={workbench.repoContext}
          selectedFile={workbench.selectedFile}
          isFetchingFiles={workbench.isFetchingFiles}
          language={workbench.language}
          testFramework={workbench.testFramework}
          isLoading={workbench.isLoading}
          validationError={workbench.validationError}
          submitButtonRef={workbench.submitButtonRef}
          onInputModeChange={workbench.handleInputModeChange}
          onCodeChange={workbench.handleCodeChange}
          onDropCodeFile={workbench.handleDropCodeFile}
          onDropError={workbench.handleDropError}
          onGithubUrlChange={workbench.handleGithubUrlChange}
          onFetchRepoFiles={workbench.handleFetchRepoFiles}
          onSelectRepoFile={workbench.handleSelectRepoFile}
          onLanguageChange={workbench.setLanguage}
          onTestFrameworkChange={workbench.setTestFramework}
          onLoadSample={workbench.handleLoadSample}
          onClear={workbench.handleClear}
          onClearError={workbench.handleClearError}
          onSubmit={workbench.handleSubmit}
        />
      </div>

      <div
        ref={workbench.resultsContainerRef}
        className="min-w-0 lg:col-span-7"
      >
        <AuditResults
          result={workbench.result}
          submittedCode={workbench.submittedCode}
          isLoading={workbench.isLoading}
          error={workbench.apiError}
          onTrySample={workbench.handleTrySampleFromEmptyState}
          onRetry={workbench.handleRetry}
        />
      </div>
    </div>
  );
}
