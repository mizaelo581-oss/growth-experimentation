import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import {
  cacheExperiment,
  cacheExperimentDetail,
  cacheExperimentList,
  cacheMetric,
  cacheMetricList,
  getCachedExperiment,
  getCachedExperiments,
  getCachedMetrics,
  patchCachedExperiment,
  removeCachedExperiment,
  removeCachedMetric,
} from "@/lib/experiment-cache";

export const experimentsQuery = queryOptions({
  queryKey: ["experiments"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("experiments")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      const cached = getCachedExperiments();
      if (cached) return cached;
      throw new Error(error.message);
    }
    return cacheExperimentList(data);
  },
});

export const experimentMetricsQuery = queryOptions({
  queryKey: ["experiment-metrics"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("experiment_metrics")
      .select("*")
      .order("created_at", { ascending: true });
    if (error) {
      const cached = getCachedMetrics();
      if (cached) return cached;
      throw new Error(error.message);
    }
    return cacheMetricList(data);
  },
});

export const experimentQuery = (id: string) =>
  queryOptions({
    queryKey: ["experiments", id],
    queryFn: async () => {
      const [{ data, error }, metrics] = await Promise.all([
        supabase.from("experiments").select("*").eq("id", id).maybeSingle(),
        supabase.from("experiment_metrics").select("*").eq("experiment_id", id).order("created_at"),
      ]);
      if (error || metrics.error) {
        const cached = getCachedExperiment(id);
        if (cached) return cached;
        throw new Error(error?.message ?? metrics.error?.message);
      }
      if (data) cacheExperimentDetail(data, metrics.data);
      else {
        const cached = getCachedExperiment(id);
        if (cached) return cached;
      }
      return data ? { experiment: data, metrics: metrics.data } : null;
    },
  });

export async function createExperiment(input: TablesInsert<"experiments">) {
  const { data, error } = await supabase.from("experiments").insert(input).select("*").single();
  if (error) throw new Error(error.message);
  cacheExperiment(data);
  return data;
}

export async function updateExperiment(id: string, patch: TablesUpdate<"experiments">) {
  const { error } = await supabase.from("experiments").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
  patchCachedExperiment(id, patch);
}

export async function deleteExperiment(id: string) {
  const { error } = await supabase.from("experiments").delete().eq("id", id);
  if (error) throw new Error(error.message);
  removeCachedExperiment(id);
}

export async function addMetric(input: TablesInsert<"experiment_metrics">) {
  const { data, error } = await supabase
    .from("experiment_metrics")
    .insert(input)
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  cacheMetric(data);
}

export async function deleteMetric(id: string) {
  const { error } = await supabase.from("experiment_metrics").delete().eq("id", id);
  if (error) throw new Error(error.message);
  removeCachedMetric(id);
}
