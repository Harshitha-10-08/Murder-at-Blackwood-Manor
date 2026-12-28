export function Crest({ className = '' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 44 48" fill="none" aria-hidden="true">
      <path d="M22 2 40 12v23L22 46 4 35V12L22 2Z" stroke="currentColor" strokeWidth="1" />
      <path d="M22 7 35.5 14.5v18.8L22 41.5 8.5 33.3V14.5L22 7Z" stroke="currentColor" strokeWidth=".5" opacity=".55" />
      <path d="M15 32V20l7-7 7 7v12H15Z M12 32h20 M19 32v-8h6v8 M15 20h14 M22 9v4" stroke="currentColor" strokeWidth="1.2" />
      <path d="M18 20v-2m8 2v-2M12 16v16m20-16v16m-22-16h4m16 0h4" stroke="currentColor" strokeWidth="1" />
      <circle cx="22" cy="19" r="1" fill="currentColor" />
    </svg>
  );
}

export function Brand({ onClick }: { onClick: () => void }) {
  return (
    <button className="brand" onClick={onClick} aria-label="Blackwood Manor home">
      <Crest />
      <span className="brand-wordmark">BLACKWOOD<span>MANOR</span></span>
    </button>
  );
}