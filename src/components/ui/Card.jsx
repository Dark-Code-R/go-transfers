import React from "react";
import classNames from "classnames";

export function Card({ children, className = "" }) {
  return (
    <div
      className={classNames(
        "rounded-lg border border-gray-200 bg-white shadow-sm",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = "" }) {
  return (
    <div className={classNames("p-4 border-b border-gray-200", className)}>
      {children}
    </div>
  );
}

export function CardContent({ children, className = "" }) {
  return (
    <div className={classNames("p-4", className)}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = "" }) {
  return (
    <h3 className={classNames("text-lg font-semibold", className)}>
      {children}
    </h3>
  );
}

export function CardDescription({ children, className = "" }) {
  return (
    <p className={classNames("text-sm text-gray-500", className)}>
      {children}
    </p>
  );
}
