import type { ValidationIssue } from '@schema/shared';

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw Object.assign(new Error((data as { error?: string }).error ?? 'A solicitação não foi concluída.'), {
      issues: (data as { errors?: ValidationIssue[] }).errors,
    });
  }
  return data as T;
}

export function pageError(error: unknown) {
  return error instanceof Error ? error.message : 'Ocorreu um erro inesperado.';
}