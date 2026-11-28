import { Droplets, Flame, FileText, Sun, Wind, Zap, type LucideIcon } from "lucide-react";

export const DISCIPLINE_ICONS: Record<string, LucideIcon> = {
  Electrical: Zap,
  Mechanical: Wind,
  Plumbing: Droplets,
  Fire: Flame,
  Solar: Sun,
  Reports: FileText,
};
