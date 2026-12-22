export function Icon({ kind = "qr" }) {
  const shapes = {
    qr: "M3 9V3H9V9ZM15 3H21V9H15ZM3 15H9V21H3ZM15 15H18V18H21V21M15 21V20M21 14V15",
    ok: "M4 12l5 5L20 6",
    bad: "M6 6l12 12M6 18L18 6",
    warn: "M12 5v9M12 19v.2",
    wait: "M12 5v7l5 3",
  };
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width="26"
      height="26"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={shapes[kind]} />
    </svg>
  );
}
