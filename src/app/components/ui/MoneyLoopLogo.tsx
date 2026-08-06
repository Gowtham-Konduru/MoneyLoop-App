import { motion } from 'motion/react';
import { useState } from 'react';

interface MoneyLoopLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  animated?: boolean;
}

const sizeClasses = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
  xl: 'w-16 h-16',
};

export default function MoneyLoopLogo({ 
  size = 'md', 
  className = '', 
  animated = true 
}: MoneyLoopLogoProps) {
  const [imgError, setImgError] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  
  // Handle image loading errors
  const handleImageError = () => {
    console.log('Logo image failed to load, using fallback');
    setImgError(true);
  };

  // Handle successful image load
  const handleImageLoad = () => {
    setImgLoaded(true);
  };

  // Fallback logo if image fails to load
  if (imgError) {
    return (
      <motion.div
        whileHover={animated ? { rotate: 360 } : undefined}
        transition={animated ? { duration: 0.5 } : undefined}
        className={`${sizeClasses[size]} ${className} bg-gradient-to-br from-[#1B4FFF] to-[#00C896] rounded-xl flex items-center justify-center text-white font-bold shadow-lg`}
      >
        ML
      </motion.div>
    );
  }

  return (
    <motion.div
      whileHover={animated ? { scale: 1.08, rotate: 5 } : undefined}
      transition={{ type: 'spring', stiffness: 300, damping: 15 }}
      className={`${sizeClasses[size]} ${className} relative flex items-center justify-center`}
    >
      {/* Animated gradient layer masked by the logo image */}
      <div
        className="absolute inset-0 bg-gradient-to-tr from-[#6366F1] via-[#A855F7] to-[#EC4899] transition-opacity duration-300"
        style={{
          WebkitMaskImage: 'url("/app%20logo.png")',
          maskImage: 'url("/app%20logo.png")',
          WebkitMaskSize: 'contain',
          maskSize: 'contain',
          WebkitMaskRepeat: 'no-repeat',
          maskRepeat: 'no-repeat',
          WebkitMaskPosition: 'center',
          maskPosition: 'center',
          animation: animated ? 'logo-gradient-flow 6s linear infinite' : 'none',
          backgroundSize: '200% 200%',
          opacity: imgLoaded ? 1 : 0,
        }}
      />
      
      {/* Hidden img to handle load/error events and maintain aspect ratio bounds */}
      <img
        src="/app%20logo.png"
        alt="MoneyLoop Logo"
        className="max-w-full max-h-full object-contain opacity-0 pointer-events-none"
        onError={handleImageError}
        onLoad={handleImageLoad}
      />

      {!imgLoaded && (
        <div className="absolute inset-0 bg-gradient-to-br from-[#1B4FFF]/20 to-[#00C896]/20 rounded-xl flex items-center justify-center">
          <div className="w-4 h-4 border-2 border-[#1B4FFF] border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}

      <style>{`
        @keyframes logo-gradient-flow {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
      `}</style>
    </motion.div>
  );
}

