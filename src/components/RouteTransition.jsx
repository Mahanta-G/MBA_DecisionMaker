"use client";

import { usePathname } from "next/navigation";

export default function RouteTransition({ children }) {
  const pathname = usePathname();

  return (
    <div
      key={pathname}
      id="main-content"
      tabIndex={-1}
      className="route-enter flex-1 outline-none"
    >
      {children}
    </div>
  );
}
