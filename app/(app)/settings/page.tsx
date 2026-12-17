import type { Metadata } from "next";
import { EmailSettingsCard } from "@/features/email-settings/components/email-settings-card";
import { LicenseCard } from "@/features/license";
import { EndpointsSettings } from "@/features/settings/components/endpoints-settings";

export const metadata: Metadata = { title: "Settings" };

const Page = () => {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 p-4">
      <EndpointsSettings />
      <EmailSettingsCard />
      <LicenseCard className="flex-1" />
    </div>
  );
};

export default Page;
