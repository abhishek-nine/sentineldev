"use client";

import { Upload } from "lucide-react";
import type { ReactElement } from "react";

export interface CodeEditorPaneProps {
  code: string;
  lineNumbers: readonly number[];
  hasOverflowLines: boolean;
  validationError: string | null;
  onCodeChange: (value: string) => void;
}

/**
 * Monospace code editor textarea with line-number gutter, drag-and-drop hint,
 * and inline field validation feedback.
 */
export function CodeEditorPane({
  code,
  lineNumbers,
  hasOverflowLines,
  validationError,
  onCodeChange,
}: CodeEditorPaneProps): ReactElement {
  return (
    <div className="p-2">
      <div className="flex">
        <div
          aria-hidden="true"
          className="hidden select-none border-r border-slate-800/80 py-2 pr-3 pl-2 text-right font-mono text-xs leading-relaxed text-slate-400 sm:block"
        >
          {lineNumbers.map((num) => (
            <div key={num}>{num}</div>
          ))}
          {hasOverflowLines ? <div>…</div> : null}
        </div>
        <textarea
          id="audit-code"
          name="code"
          value={code}
          onChange={(event) => onCodeChange(event.target.value)}
          aria-describedby={
            validationError
              ? "code-help code-char-count audit-validation-error"
              : "code-help code-char-count"
          }
          aria-invalid={Boolean(validationError)}
          placeholder="// Paste code here or drag & drop a source file (10–15,000 chars)..."
          className="h-72 min-h-[280px] w-full resize-y bg-transparent px-3 py-2 font-mono text-sm leading-relaxed text-slate-100 placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        />
      </div>
      <p
        id="code-help"
        className="mt-1 flex items-center gap-1.5 px-2 pb-1 text-xs text-slate-300"
      >
        <Upload className="h-3.5 w-3.5 text-slate-300" aria-hidden="true" />
        Drag &amp; drop a file or paste 10–15,000 characters. Wrapped as
        untrusted data.
      </p>
      {validationError ? (
        <p
          id="audit-validation-error"
          role="alert"
          className="mt-1 px-2 pb-1 text-xs font-medium text-rose-300"
        >
          {validationError}
        </p>
      ) : null}
    </div>
  );
}
