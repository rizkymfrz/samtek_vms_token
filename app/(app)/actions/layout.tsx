import { PageShell } from "@/components/layout/page-shell";
import { ActionNavPanel } from "@/features/actions/components/action-nav-panel";

const ActionsLayout = ({ children }: LayoutProps<"/actions">) => {
  return (
    <PageShell>
      <ActionNavPanel />
      {children}
    </PageShell>
  );
};

export default ActionsLayout;
