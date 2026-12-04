import type { Metadata } from "next";
import { Suspense } from "react";
import { ContactsGate } from "@/features/contacts/components/contacts-gate";
import { ContactsSkeleton } from "@/features/contacts/components/contacts-skeleton";
import { ContactsView } from "@/features/contacts/components/contacts-view";

export const metadata: Metadata = { title: "Notifications" };

const Page = () => {
  return (
    <Suspense fallback={<ContactsSkeleton />}>
      <ContactsGate render={(data) => <ContactsView data={data} />} />
    </Suspense>
  );
};

export default Page;
