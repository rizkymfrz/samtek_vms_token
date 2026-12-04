import { PageShell } from "@/components/layout/page-shell";
import { NotificationNavPanel } from "@/features/notification-routes/components/notification-nav-panel";

const NotificationsLayout = ({ children }: LayoutProps<"/notifications">) => {
  return (
    <PageShell>
      <NotificationNavPanel />
      {children}
    </PageShell>
  );
};

export default NotificationsLayout;
