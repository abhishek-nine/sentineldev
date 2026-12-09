"use client";

import { AlertCircle, AlertTriangle, Info, ShieldAlert } from "lucide-react";
import type { ReactElement } from "react";
import type { SeverityLevel } from "@/types/audit";

/**
 * Semantic icon accompanying a severity level label so status never relies on
 * color alone.
 */
export function SeverityIcon({
  severity,
}: {
  severity: SeverityLevel;
}): ReactElement {
  if (severity === "critical") {
    return <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />;
  }
  if (severity === "high") {
    return <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />;
  }
  if (severity === "medium") {
    return <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />;
  }
  return <Info className="h-3.5 w-3.5" aria-hidden="true" />;
}
