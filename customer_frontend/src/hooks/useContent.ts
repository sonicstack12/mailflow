import {
  Server,
  FileText,
  Upload,
  Clock,
  BarChart3,
  Shield,
  Globe,
  Lock,
  Rocket,
  Target,
  RefreshCw,
  CheckCircle,
  Users,
  Mail,
  Gift,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { LANDING_CONTENT } from "@/data/landingContent";

export interface Feature {
  id: string;
  icon: string;
  title: string;
  description: string;
  order: number;
}

export interface Step {
  id: string;
  number: string;
  title: string;
  description: string;
  icon: string;
  order: number;
}

export interface Benefit {
  id: string;
  icon: string;
  title: string;
  description: string;
  order: number;
}

export interface UseCase {
  id: string;
  title: string;
  description: string;
  icon: string;
  order: number;
}

export interface PricingPlan {
  id: string;
  name: string;
  icon: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number;
  features: string[];
  cta: string;
  popular: boolean;
  highlight: string | null;
  order: number;
}

export interface ContentData {
  features: Feature[];
  steps: Step[];
  benefits: Benefit[];
  useCases: UseCase[];
  pricingPlans: PricingPlan[];
}

/** Homepage marketing content is static and bundled — no network round-trip. */
export function useContent() {
  return {
    content: LANDING_CONTENT,
    loading: false,
    error: null as string | null,
  };
}

export const iconMap: Record<string, LucideIcon> = {
  Server,
  FileText,
  Upload,
  Clock,
  BarChart3,
  Shield,
  Globe,
  Lock,
  Rocket,
  Target,
  RefreshCw,
  CheckCircle,
  Users,
  Mail,
  Gift,
  Sparkles,
};

export function getIcon(iconName: string): LucideIcon {
  return iconMap[iconName] || Server;
}
