// VIEW (composant) — logo papillon Kipepeo
export default function Logo() {
  return (
    <span className="inline-flex items-baseline text-blue-600 group-hover:text-blue-700 transition-colors">
      <svg className="w-9 h-9 self-center -mr-1" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <g transform="rotate(-12 22 22)">
          <rect x="13.5" y="10.5" width="4.4" height="24" rx="2.2" fill="currentColor" />
          <circle cx="15.2" cy="7.8" r="2.5" fill="currentColor" />
          <path d="M14.2 6.0C12.0 3.0 8.8 2.2 6.5 3.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M15.6 5.6C14.5 2.8 12.8 1.4 10.8 1.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M17.9 21.5C21.5 16.0 30.0 7.2 37.2 9.4C40.4 10.4 39.6 16.0 34.8 19.3C30.0 22.6 22.5 23.0 17.9 22.5Z" fill="currentColor" />
          <path d="M17.9 23.2C22.5 23.8 30.2 25.5 35.4 30.6C38.4 33.5 36.8 38.2 32.4 37.6C27.2 36.9 21.0 29.5 17.9 24.4Z" fill="currentColor" fillOpacity="0.82" />
        </g>
      </svg>
      <span className="text-2xl font-extrabold tracking-tight leading-none">ipepeo</span>
    </span>
  );
}
