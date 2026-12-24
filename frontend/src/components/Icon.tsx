const PATHS = {
  home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  scan: "M10 3a7 7 0 1 0 0 14a7 7 0 0 0 0-14zM15 15l6 6M6 10h2l1-3 2 6 1-3h2",
  demo: "M9 3h6M10 3v6l-5 10q0 2 2 2h10q2 0 2-2l-5-10V3",
  bell: "M6 17v-6a6 6 0 0 1 12 0v6l2 1H4zM10 21h4",
  info: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 11v6M12 7v1",
  shield: "M12 3l8 3v5c0 5-3 8-8 10-5-2-8-5-8-10V6z",
  lock: "M6 11h12v10H6zM9 11V7a3 3 0 0 1 6 0v4",
  code: "M8 7l-5 5 5 5M16 7l5 5-5 5",
  refresh: "M20 11a8 8 0 1 0-2 6M20 4v7h-7",
  mail: "M3 6h18v12H3zM3 7l9 7 9-7",
  print: "M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z",
};

export type IconName = keyof typeof PATHS;

export default function Icon({ name }: { name: IconName }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={PATHS[name]} fill="none" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
