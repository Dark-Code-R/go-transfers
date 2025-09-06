import React from "react";
import classNames from "classnames";

export function Input({ className = "", ...props }) {
  return (
    <input
      className={classNames(
        "w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-go-turquoise",
        className
      )}
      {...props}
    />
  );
}
