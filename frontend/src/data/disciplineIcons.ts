import { Droplets, Flame, FileText, Wind, Zap, type LucideIcon } from "lucide-react";

export const DISCIPLINE_ICONS: Record<string, LucideIcon> = {
  Electrical: Zap,
  Mechanical: Wind,
  Plumbing: Droplets,
  Fire: Flame,
  Reports: FileText,
};
