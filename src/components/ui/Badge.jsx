import React from "react";
import classNames from "classnames";

export function Badge({ children, className = "" }) {
  return (
    <span
      className={classNames(
        "inline-block px-3 py-1 text-xs font-medium rounded-full",
        className
      )}
    >
      {children}
    </span>
  );
}
