export type CatalogAnalytic = {
  id: string;
  label: string;
  groupSlug: string;
  isAlert: boolean;
  recognizer: string | null;
  hasStats: boolean;
};

export type AnalyticGroup = {
  slug: string;
  title: string;
  description: string;
  analyticIds: string[];
  recognizer: string | null;
  hasStats: boolean;
};

export type AnalyticCatalog = {
  analytics: CatalogAnalytic[];
  groups: AnalyticGroup[];
};
