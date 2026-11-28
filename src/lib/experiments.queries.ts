import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { TablesInsert, TablesUpdate } from "@/integrations/supabase/types";

export const experimentsQuery = queryOptions({
  queryKey: ["experiments"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("experiments")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data;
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
      if (error) throw new Error(error.message);
      if (metrics.error) throw new Error(metrics.error.message);
      return data ? { experiment: data, metrics: metrics.data } : null;
    },
  });

export async function createExperiment(input: TablesInsert<"experiments">) {
  const { data, error } = await supabase.from("experiments").insert(input).select("id").single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateExperiment(id: string, patch: TablesUpdate<"experiments">) {
  const { error } = await supabase.from("experiments").update(patch).eq("id", id);
  if (error) throw new Error(error.message);
}

export async function deleteExperiment(id: string) {
  const { error } = await supabase.from("experiments").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

export async function addMetric(input: TablesInsert<"experiment_metrics">) {
  const { error } = await supabase.from("experiment_metrics").insert(input);
  if (error) throw new Error(error.message);
}

export async function deleteMetric(id: string) {
  const { error } = await supabase.from("experiment_metrics").delete().eq("id", id);
  if (error) throw new Error(error.message);
}
