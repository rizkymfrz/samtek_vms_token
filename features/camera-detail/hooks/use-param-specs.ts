"use client";
import { type ParamSpec, useAnalyticCatalog } from "@/features/edge-status";

const NO_SPECS: ParamSpec[] = [];

export const useParamSpecs = (edgeId: string, analyticId: string | null) => {
  const catalog = useAnalyticCatalog(edgeId);
  if (!analyticId) return { specs: NO_SPECS, isKnown: true };
  const announced = catalog.find((analytic) => analytic.id === analyticId);
  return {
    specs: announced?.params ?? NO_SPECS,
    isKnown: announced !== undefined,
  };
};
