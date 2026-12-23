import {
  ActivityIcon,
  BarChart3Icon,
  BellIcon,
  BellRingIcon,
  Building2Icon,
  CctvIcon,
  ContactIcon,
  DatabaseIcon,
  FileAudioIcon,
  HardDriveIcon,
  HistoryIcon,
  LayoutDashboardIcon,
  type LucideIcon,
  MailIcon,
  MapIcon,
  RadioIcon,
  RewindIcon,
  RouteIcon,
  ScanSearchIcon,
  SendIcon,
  ServerIcon,
  SettingsIcon,
  TicketIcon,
  UsersIcon,
  Volume2Icon,
  ZapIcon,
} from "lucide-react";

export type NavChildren =
  | "floorplan"
  | "cameras"
  | "servers"
  | "speakers"
  | "nvrs"
  | "storage"
  | "actions";

export type NavItem = {
  href: string;
  title: string;
  icon: LucideIcon;
  children?: NavChildren;
};

type NavGroup = { label: string; items: NavItem[] };

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Monitoring",
    items: [
      { href: "/dashboard", title: "Dashboard", icon: LayoutDashboardIcon },
      { href: "/live", title: "Live view", icon: RadioIcon },
      { href: "/playback", title: "Playback", icon: RewindIcon },
      { href: "/alerts", title: "Alarms", icon: BellIcon },
      { href: "/events", title: "Camera events", icon: ActivityIcon },
      { href: "/search", title: "Object search", icon: ScanSearchIcon },
      { href: "/tickets", title: "Tickets", icon: TicketIcon },
    ],
  },
  {
    label: "Locations",
    items: [
      {
        href: "/floorplan",
        title: "Floor plans",
        icon: Building2Icon,
        children: "floorplan",
      },
      { href: "/map", title: "Map", icon: MapIcon },
    ],
  },
  {
    label: "Devices",
    items: [
      {
        href: "/cameras",
        title: "Cameras",
        icon: CctvIcon,
        children: "cameras",
      },
      {
        href: "/servers",
        title: "Edge servers",
        icon: ServerIcon,
        children: "servers",
      },
      {
        href: "/speakers",
        title: "Speakers",
        icon: Volume2Icon,
        children: "speakers",
      },
      {
        href: "/nvrs",
        title: "NVRs",
        icon: HardDriveIcon,
        children: "nvrs",
      },
      {
        href: "/actions",
        title: "Actions",
        icon: ZapIcon,
        children: "actions",
      },
      {
        href: "/storage",
        title: "Storage",
        icon: DatabaseIcon,
        children: "storage",
      },
    ],
  },
  {
    label: "Reports",
    items: [{ href: "/analytics", title: "Analytics", icon: BarChart3Icon }],
  },
  {
    label: "Administration",
    items: [
      { href: "/users", title: "Users", icon: UsersIcon },
      { href: "/notifications", title: "Notifications", icon: BellRingIcon },
    ],
  },
];

export const SPEAKER_NAV_ITEMS: NavItem[] = [
  { href: "/speakers", title: "Speakers", icon: Volume2Icon },
  { href: "/speakers/audio", title: "Audio", icon: FileAudioIcon },
  { href: "/speakers/history", title: "Play history", icon: HistoryIcon },
];

export const ACTION_NAV_ITEMS: NavItem[] = [
  { href: "/actions", title: "Actions", icon: ZapIcon },
  { href: "/actions/history", title: "Delivery history", icon: HistoryIcon },
];

export const NOTIFICATION_NAV_ITEMS: NavItem[] = [
  { href: "/notifications", title: "Contacts", icon: ContactIcon },
  { href: "/notifications/routes", title: "Routes", icon: RouteIcon },
  { href: "/notifications/templates", title: "Templates", icon: MailIcon },
  { href: "/notifications/history", title: "History", icon: SendIcon },
];

export const NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

export const SETTINGS_ITEM: NavItem = {
  href: "/settings",
  title: "Settings",
  icon: SettingsIcon,
};
