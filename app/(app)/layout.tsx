import { Suspense } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { PageBackdrop } from "@/components/layout/page-backdrop";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/toast";
import { AlarmToaster } from "@/features/alerts/components/alarm-toaster";
import { AlertNotifications } from "@/features/alerts/components/alert-notifications";
import { UserMenu } from "@/features/auth/components/user-menu";
import { DeviceStatus } from "@/features/cameras/components/device-status";
import { StreamLossNotice } from "@/features/cameras/components/stream-loss-notice";
import { EdgeStatusConnector } from "@/features/edge-status";
import { GlobalSearch } from "@/features/search/components/global-search";
import { EndpointsSync } from "@/features/settings/components/endpoints-sync";
import { QueryProvider } from "@/providers/query-provider";

const AppLayout = ({ children }: LayoutProps<"/">) => {
  return (
    <QueryProvider>
      <EndpointsSync />
      <EdgeStatusConnector />
      <Toaster>
        <AlarmToaster />
        <StreamLossNotice />
        <SidebarProvider>
          <Suspense fallback={null}>
            <AppSidebar footer={<UserMenu />} />
          </Suspense>
          <SidebarInset className="isolate min-w-0">
            <PageBackdrop intensity={4} />
            <AppHeader
              status={<DeviceStatus />}
              search={<GlobalSearch />}
              notifications={<AlertNotifications />}
            />
            <main className="flex-1">{children}</main>
          </SidebarInset>
        </SidebarProvider>
      </Toaster>
    </QueryProvider>
  );
};

export default AppLayout;
