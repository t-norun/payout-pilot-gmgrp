import type { SVGProps } from "react";

export function Logo(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M12 22v-6" />
      <path d="M15 13l-3-3-3 3" />
      <path d="M12 10V2" />
      <path d="M18.39 12.61c.4-1.5.4-3 0-4.5" />
      <path d="M12.61 18.39c-1.5.4-3 .4-4.5 0" />
      <path d="M5.61 11.39a8.99 8.99 0 0 0 0 4.5" />
      <path d="M11.39 5.61a8.99 8.99 0 0 1 4.5 0" />
    </svg>
  );
}
