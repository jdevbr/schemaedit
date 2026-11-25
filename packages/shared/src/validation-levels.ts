import { splitIssueFieldPath } from './remediation.js';

export type ValidationIssueLevel = 'error' | 'warning';

export type IssueLike = { path: string; message: string; level?: ValidationIssueLevel };

/** Metadados de cópia (alias/modos) em contextos ≠ listagem não bloqueiam save — alinhado ao PUT da API. */
export function issueLevelForCopyContext(issue: IssueLike): ValidationIssueLevel {
  const { property } = splitIssueFieldPath(issue.path);
  if (property === 'alias' && issue.message.includes('rótulo')) return 'warning';
  if ((property === 'insertmode' || property === 'editmode') && issue.message.includes('modo')) return 'warning';
  return 'error';
}

export function isBlockingValidationIssue(issue: IssueLike): boolean {
  return (issue.level ?? 'error') === 'error';
}

export function partitionValidationIssues(issues: IssueLike[]): {
  blocking: IssueLike[];
  warnings: IssueLike[];
} {
  const blocking: IssueLike[] = [];
  const warnings: IssueLike[] = [];
  for (const issue of issues) {
    if (isBlockingValidationIssue(issue)) blocking.push(issue);
    else warnings.push(issue);
  }
  return { blocking, warnings };
}