import React, { useState } from 'react';
import {
  BatteryCharging,
  BookOpen,
  Calculator,
  Camera,
  Dumbbell,
  Laptop,
  Package,
  Plug,
  Umbrella,
  Wrench,
} from 'lucide-react';
import type { ItemCategory } from '../types';

interface ItemImageProps {
  src?: string;
  alt: string;
  category?: Exclude<ItemCategory, '전체'>;
  className?: string;
}

function getCategoryIcon(category?: Exclude<ItemCategory, '전체'>) {
  switch (category) {
    case '계산기':
      return <Calculator className="w-7 h-7 text-[#1D56F0]" />;
    case '보조배터리':
      return <BatteryCharging className="w-7 h-7 text-[#1D56F0]" />;
    case '우산':
      return <Umbrella className="w-7 h-7 text-[#1D56F0]" />;
    case '충전기':
      return <Plug className="w-7 h-7 text-[#1D56F0]" />;
    case '전공서적':
      return <BookOpen className="w-7 h-7 text-[#1D56F0]" />;
    case '노트북':
      return <Laptop className="w-7 h-7 text-[#1D56F0]" />;
    case '촬영 장비':
      return <Camera className="w-7 h-7 text-[#1D56F0]" />;
    case '실습 도구':
      return <Wrench className="w-7 h-7 text-[#1D56F0]" />;
    case '체육용품':
      return <Dumbbell className="w-7 h-7 text-[#1D56F0]" />;
    default:
      return <Package className="w-7 h-7 text-[#1D56F0]" />;
  }
}

export const ItemImage: React.FC<ItemImageProps> = ({
  src,
  alt,
  category,
  className = 'w-full h-full object-cover',
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EFF4FF] via-[#F5F7FB] to-[#E5EEFF] text-center p-2 ${className}`}
        role="img"
        aria-label={alt}
      >
        <div className="w-11 h-11 rounded-2xl bg-white/90 shadow-xs flex items-center justify-center mb-1.5">
          {getCategoryIcon(category)}
        </div>
        {category && (
          <span className="text-[11px] font-semibold text-[#4B5563] line-clamp-1">
            {category}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
