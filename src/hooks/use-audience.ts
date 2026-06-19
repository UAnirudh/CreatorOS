'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

interface AudienceMember {
  id: string;
  creatorId: string;
  canonicalUsername: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  email: string | null;
  firstSeenAt: string;
  lastSeenAt: string;
  totalInteractions: number;
  platforms: unknown;
  metadata: unknown;
  createdAt: string;
  updatedAt: string;
}

interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

interface AudienceFilters {
  tier?: string;
  platform?: string;
  tag?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

interface UseAudienceOptions {
  page?: number;
  limit?: number;
  filters?: AudienceFilters;
  enabled?: boolean;
}

interface UseAudienceReturn {
  members: AudienceMember[];
  loading: boolean;
  error: string | null;
  meta: PaginationMeta | null;
  refetch: () => Promise<void>;
  setPage: (page: number) => void;
  setFilters: (filters: AudienceFilters) => void;
}

export function useAudience(options: UseAudienceOptions = {}): UseAudienceReturn {
  const {
    page: initialPage = 1,
    limit = 20,
    filters: initialFilters = {},
    enabled = true,
  } = options;

  const [members, setMembers] = useState<AudienceMember[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);
  const [page, setPage] = useState(initialPage);
  const [filters, setFilters] = useState<AudienceFilters>(initialFilters);
  const abortControllerRef = useRef<AbortController | null>(null);

  const fetchAudience = useCallback(async () => {
    if (!enabled) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', String(limit));

      if (filters.tier) params.set('tier', filters.tier);
      if (filters.platform) params.set('platform', filters.platform);
      if (filters.tag) params.set('tag', filters.tag);
      if (filters.sortBy) params.set('sortBy', filters.sortBy);
      if (filters.sortOrder) params.set('sortOrder', filters.sortOrder);

      const response = await fetch(`/api/audience?${params.toString()}`, {
        signal: controller.signal,
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(
          body?.error ?? `Request failed with status ${response.status}`
        );
      }

      const json = await response.json();

      if (!controller.signal.aborted) {
        setMembers(json.data ?? []);
        setMeta(json.meta ?? null);
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const message =
        err instanceof Error ? err.message : 'Failed to fetch audience';
      if (!controller.signal.aborted) {
        setError(message);
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  }, [page, limit, filters, enabled]);

  useEffect(() => {
    fetchAudience();

    return () => {
      abortControllerRef.current?.abort();
    };
  }, [fetchAudience]);

  const handleSetFilters = useCallback((newFilters: AudienceFilters) => {
    setFilters(newFilters);
    setPage(1);
  }, []);

  return {
    members,
    loading,
    error,
    meta,
    refetch: fetchAudience,
    setPage,
    setFilters: handleSetFilters,
  };
}
