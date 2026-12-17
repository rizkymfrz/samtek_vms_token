import type { Metadata } from "next";
import { EmailSettingsCard } from "@/features/email-settings/components/email-settings-card";
import { EndpointsSettings } from "@/features/settings/components/endpoints-settings";

export const metadata: Metadata = { title: "Settings" };

const Page = () => {
  return (
    <div className="flex min-w-0 flex-1 flex-col p-4">
      <div className="flex flex-col gap-4">
        <EndpointsSettings />
        <div className="grid gap-4 lg:grid-cols-2">
          <EmailSettingsCard />
        </div>
      </div>
    </div>
  );
};

export default Page;
