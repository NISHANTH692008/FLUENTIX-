import React, { useState } from 'react';
import { Award, BookOpen, GraduationCap, Sparkles, UserCheck } from 'lucide-react';

export type MascotVariant =
  | 'owl'
  | 'hero'
  | 'trophy'
  | 'solitaire'
  | 'male_teacher'
  | 'female_teacher';

interface MascotIllustrationProps {
  variant: MascotVariant;
  alt: string;
  className?: string;
  fit?: 'cover' | 'contain';
}

const ASSET_MAP: Record<MascotVariant, string> = {
  owl: '/src/assets/images/cartoon_mascot_owl_1797170032323.jpg',
  hero: '/src/assets/images/cartoon_hero_banner_1797170032791.jpg',
  trophy: '/src/assets/images/cartoon_trophy_celebration_1797170032883.jpg',
  solitaire: '/src/assets/images/cartoon_adelaide_solitaire_1797235644533.jpg',
  male_teacher: '/src/assets/images/cartoon_teacher_male_1797247901756.jpg',
  female_teacher: '/src/assets/images/cartoon_teacher_female_1797247902225.jpg',
};

export const MascotIllustration: React.FC<MascotIllustrationProps> = ({
  variant,
  alt,
  className = '',
  fit = 'cover',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    const FallbackIcon =
      variant === 'trophy'
        ? Award
        : variant === 'hero'
        ? GraduationCap
        : variant === 'solitaire'
        ? Sparkles
        : variant === 'male_teacher' || variant === 'female_teacher'
        ? UserCheck
        : BookOpen;

    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex items-center justify-center rounded-2xl border-2 border-[#1E1B4B] bg-gradient-to-br from-[#FEF3C7] via-[#FFFBF2] to-[#DBEAFE] text-[#1E1B4B] ${className}`}
      >
        <FallbackIcon className="h-10 w-10 text-[#2563EB]" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={ASSET_MAP[variant]}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`border-2 border-[#1E1B4B] ${fit === 'contain' ? 'object-contain' : 'object-cover'} ${className}`}
    />
  );
};
