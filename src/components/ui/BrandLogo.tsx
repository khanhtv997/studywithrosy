interface BrandLogoProps {
  /** Rendered size in pixels; the image is 128/192 px so it stays sharp on retina screens. */
  size?: number;
  className?: string;
  /** "vintage": burgundy and gold on a transparent background, for the public website. */
  variant?: 'default' | 'vintage';
}

/** The EduPath mark (public/logo-*.png, cut from eduassess_logo_icon.jpg). Decorative: the name is always written next to it. */
export function BrandLogo({ size = 40, className = '', variant = 'default' }: BrandLogoProps) {
  const name = variant === 'vintage' ? 'logo-vintage' : 'logo';
  return <img src={size > 64 ? `/${name}-192.png` : `/${name}-128.png`} width={size} height={size} alt="" aria-hidden="true"
    className={`brand-logo ${className}`} draggable={false} />;
}
