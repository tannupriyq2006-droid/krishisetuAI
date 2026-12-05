import { Sprout } from 'lucide-react';
import { useState } from 'react';

interface CropImageProps {
  src?: string;
  alt: string;
  cropName: string;
  className?: string;
}

export function CropImage({ src, alt, cropName, className = '' }: CropImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EDF3EC] to-[#DCE7DA] text-[#14452F] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Sprout className="w-8 h-8 text-[#2D7A4D] mb-2" />
        <span className="text-sm font-semibold">{cropName}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
