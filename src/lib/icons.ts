import {
  Banknote, BarChart3, Bed, Bell, Building, Bus, CreditCard, Droplets, Eye, Flame, Globe,
  GraduationCap, HandHeart, HeartPulse, Home, Landmark, Phone, PiggyBank, Plane, Play, Receipt,
  Router, ShieldCheck, Smartphone, Sparkles, Trash, Tv, Umbrella, Wifi, Zap, type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  banknote: Banknote, "bar-chart": BarChart3, bed: Bed, bell: Bell, building: Building, bus: Bus,
  "credit-card": CreditCard, droplets: Droplets, eye: Eye, flame: Flame, globe: Globe,
  "graduation-cap": GraduationCap, "hand-heart": HandHeart, "heart-pulse": HeartPulse, home: Home,
  landmark: Landmark, phone: Phone, "piggy-bank": PiggyBank, plane: Plane, play: Play,
  receipt: Receipt, router: Router, "shield-check": ShieldCheck, smartphone: Smartphone,
  sparkles: Sparkles, trash: Trash, tv: Tv, umbrella: Umbrella, wifi: Wifi, zap: Zap,
};

export const ICON_NAMES = Object.keys(ICONS);

export function iconFor(name: string): LucideIcon {
  return ICONS[name] ?? Sparkles;
}
