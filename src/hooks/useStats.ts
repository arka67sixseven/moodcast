"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchStats, type StatsResponse } from "@/lib/api";

interface StatsState {
  data: StatsResponse | null;
  loading: boolean;
  error: string | null;
}

export function useStats(deviceId: string, refreshKey: number | string | void = 0) {
  const [state, setState] = useState<StatsState>({ data: null, loading: true, error: null });

  const refresh = useCallback(async () => {
    if (!deviceId) return;
    setState((s) => ({ ...s, loading: true }));
    try {
      const data = await fetchStats(deviceId);
      setState({ data, loading: false, error: null });
    } catch (e) {
      setState({ data: null, loading: false, error: e instanceof Error ? e.message : "Failed to load" });
    }
  }, [deviceId]);

  useEffect(() => {
    if (!deviceId) return;
    let cancelled = false;
    const load = async () => {
      try {
        const data = await fetchStats(deviceId);
        if (!cancelled) setState({ data, loading: false, error: null });
      } catch (e) {
        if (!cancelled) setState({ data: null, loading: false, error: e instanceof Error ? e.message : "Failed to load" });
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [deviceId, refreshKey]);

  return { ...state, refresh };
}