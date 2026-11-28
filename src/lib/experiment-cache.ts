import type { Experiment, ExperimentMetric } from "@/lib/experiments";

const STORAGE_KEY = "turivius-growth-experiments-v1";

type ExperimentBackup = {
  version: 1;
  savedAt: string;
  experiments: Experiment[];
  metrics: ExperimentMetric[];
};

function readBackup(): ExperimentBackup | null {
  if (typeof window === "undefined") return null;

  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null");
    if (
      typeof value !== "object" ||
      value === null ||
      !("version" in value) ||
      value.version !== 1 ||
      !("experiments" in value) ||
      !Array.isArray(value.experiments) ||
      !("metrics" in value) ||
      !Array.isArray(value.metrics)
    ) {
      return null;
    }
    return value as ExperimentBackup;
  } catch {
    return null;
  }
}

function writeBackup(backup: ExperimentBackup) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(backup));
  } catch {
    // The Supabase database remains the source of truth if browser storage is unavailable.
  }
}

function updateBackup(update: (backup: ExperimentBackup) => ExperimentBackup) {
  const backup = readBackup() ?? {
    version: 1 as const,
    savedAt: new Date().toISOString(),
    experiments: [],
    metrics: [],
  };
  writeBackup({ ...update(backup), savedAt: new Date().toISOString() });
}

export function cacheExperimentList(experiments: Experiment[]) {
  let merged = experiments;
  updateBackup((backup) => {
    const latest = new Map(experiments.map((experiment) => [experiment.id, experiment]));
    for (const experiment of backup.experiments) {
      if (!latest.has(experiment.id)) latest.set(experiment.id, experiment);
    }
    merged = [...latest.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
    return { ...backup, experiments: merged };
  });
  return merged;
}

export function cacheExperimentDetail(experiment: Experiment, metrics: ExperimentMetric[]) {
  updateBackup((backup) => ({
    ...backup,
    experiments: [experiment, ...backup.experiments.filter((item) => item.id !== experiment.id)],
    metrics: [
      ...backup.metrics.filter((metric) => metric.experiment_id !== experiment.id),
      ...metrics,
    ],
  }));
}

export function cacheExperiment(experiment: Experiment) {
  updateBackup((backup) => ({
    ...backup,
    experiments: [experiment, ...backup.experiments.filter((item) => item.id !== experiment.id)],
  }));
}

export function patchCachedExperiment(id: string, patch: Partial<Experiment>) {
  updateBackup((backup) => ({
    ...backup,
    experiments: backup.experiments.map((experiment) =>
      experiment.id === id ? { ...experiment, ...patch } : experiment,
    ),
  }));
}

export function removeCachedExperiment(id: string) {
  updateBackup((backup) => ({
    ...backup,
    experiments: backup.experiments.filter((experiment) => experiment.id !== id),
    metrics: backup.metrics.filter((metric) => metric.experiment_id !== id),
  }));
}

export function cacheMetric(metric: ExperimentMetric) {
  updateBackup((backup) => ({
    ...backup,
    metrics: [metric, ...backup.metrics.filter((item) => item.id !== metric.id)],
  }));
}

export function cacheMetricList(metrics: ExperimentMetric[]) {
  let merged = metrics;
  updateBackup((backup) => {
    const latest = new Map(metrics.map((metric) => [metric.id, metric]));
    for (const metric of backup.metrics) {
      if (!latest.has(metric.id)) latest.set(metric.id, metric);
    }
    merged = [...latest.values()].sort((a, b) => a.created_at.localeCompare(b.created_at));
    return { ...backup, metrics: merged };
  });
  return merged;
}

export function removeCachedMetric(id: string) {
  updateBackup((backup) => ({
    ...backup,
    metrics: backup.metrics.filter((metric) => metric.id !== id),
  }));
}

export function getCachedExperiments() {
  return readBackup()?.experiments ?? null;
}

export function getCachedExperiment(id: string) {
  const backup = readBackup();
  const experiment = backup?.experiments.find((item) => item.id === id);
  if (!backup || !experiment) return null;
  return {
    experiment,
    metrics: backup.metrics.filter((metric) => metric.experiment_id === id),
  };
}

export function getCachedMetrics() {
  return readBackup()?.metrics ?? null;
}
