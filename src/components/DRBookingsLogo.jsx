export default function DRBookingsLogo({ inverted = false, size = 'md' }) {
  const iconBox = size === 'sm' ? 'h-7 w-7 text-[11px]' : 'h-8 w-8 text-xs';
  const wordSize = size === 'sm' ? 'text-lg' : 'text-xl';

  return (
    <span className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap">
      <span
        className={`flex ${iconBox} items-center justify-center rounded-md bg-[#E50914] font-display font-extrabold tracking-tight text-white shadow-sm`}
        aria-hidden="true"
      >
        DR
      </span>
      <span
        className={`font-display ${wordSize} font-extrabold tracking-tight ${
          inverted ? 'text-white' : 'text-zinc-900 dark:text-white'
        }`}
      >
        DR <span className="text-[#E50914]">BOOKINGS</span>
      </span>
    </span>
  );
}
