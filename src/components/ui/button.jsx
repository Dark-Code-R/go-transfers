import React from "react";
import classNames from "classnames";

export function Button({ children, className = "", ...props }) {
  return (
    <button
      className={classNames("hero-cta", className)}
      {...props}
    >
      {children}
    </button>
  );
}
