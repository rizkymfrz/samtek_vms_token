import type { Metadata } from "next";
import { Suspense } from "react";
import { TemplatesGate } from "@/features/email-templates/components/templates-gate";
import { TemplatesSkeleton } from "@/features/email-templates/components/templates-skeleton";
import { TemplatesView } from "@/features/email-templates/components/templates-view";

export const metadata: Metadata = { title: "Templates" };

const Page = () => {
  return (
    <Suspense fallback={<TemplatesSkeleton />}>
      <TemplatesGate
        render={(templates) => <TemplatesView templates={templates} />}
      />
    </Suspense>
  );
};

export default Page;
