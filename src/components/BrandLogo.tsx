interface BrandLogoProps {
  className?: string;
  showWordmark?: boolean;
  wordmarkClassName?: string;
}

export default function BrandLogo({
  className = 'h-10 w-10',
  showWordmark = true,
  wordmarkClassName = 'font-display text-2xl font-black tracking-normal text-slate-950',
}: BrandLogoProps) {
  return (
    <span className="inline-flex items-center gap-2">
      <img src="/careloop-logo.svg" alt="CareLoop logo" className={`${className} object-contain`} />
      {showWordmark && <span className={wordmarkClassName}>CareLoop</span>}
    </span>
  );
}
