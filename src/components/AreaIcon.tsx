import {
  BookOpen,
  Briefcase,
  Compass,
  Cpu,
  HeartPulse,
  Shield,
  Sparkles,
  Target,
  Wallet,
  Wrench,
} from 'lucide-react';
import type { AreaIconKey } from '../types';

interface AreaIconProps {
  icon: AreaIconKey;
  className?: string;
}

export function AreaIcon({ icon, className = 'h-4 w-4' }: AreaIconProps) {
  switch (icon) {
    case 'cpu':
      return <Cpu className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'wrench':
      return <Wrench className={className} />;
    case 'heart':
      return <HeartPulse className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'wallet':
      return <Wallet className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'target':
    default:
      return <Target className={className} />;
  }
}
