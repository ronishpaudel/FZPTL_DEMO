export function BrandMark({ showSubtitle = false }: { showSubtitle?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3 select-none">
      <svg
        width="34"
        height="34"
        viewBox="0 0 34 34"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1"
          y="1"
          width="32"
          height="32"
          rx="7"
          fill="#141413"
          stroke="#141413"
          strokeWidth="1.5"
        />
        <rect x="7" y="7" width="8" height="8" rx="1.5" fill="#F7F6F2" />
        <rect x="19" y="7" width="8" height="8" rx="1.5" stroke="#5EEAD4" strokeWidth="1.75" />
        <path
          d="M7 24.5H19.5M19.5 24.5L16 21M19.5 24.5L16 28"
          stroke="#F7F6F2"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="24.5" cy="24.5" r="2.25" fill="#5EEAD4" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className="text-[15px] font-bold tracking-tight text-[#141413]">FZPTL</span>
        {showSubtitle && (
          <span className="mt-0.5 text-[11px] font-medium text-[#57564F]">
            Service Booking
          </span>
        )}
      </span>
    </span>
  );
}
