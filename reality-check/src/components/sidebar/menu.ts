import {
  LayoutDashboard,
  Newspaper,
  Link2,
  Mail,
  Briefcase,
  ScanFace,
  History,
  FileText,
  Settings,
} from "lucide-react";

export const menuItems = [
  {
    title: "Dashboard",
    icon: LayoutDashboard,
    path: "/dashboard",
  },
  {
    title: "Fake News",
    icon: Newspaper,
    path: "/news",
  },
  {
    title: "URL Scanner",
    icon: Link2,
    path: "/url",
  },
  {
    title: "Email Phishing",
    icon: Mail,
    path: "/email",
  },
  {
    title: "Fake Job Detection",
    icon: Briefcase,
    path: "/jobs",
  },
  {
    title: "Deepfake Detection",
    icon: ScanFace,
    path: "/deepfake",
  },
  {
    title: "History",
    icon: History,
    path: "/history",
  },
  {
    title: "Reports",
    icon: FileText,
    path: "/reports",
  },
];

export const bottomMenu = [
  {
    title: "Settings",
    icon: Settings,
    path: "/settings",
  },
];


















