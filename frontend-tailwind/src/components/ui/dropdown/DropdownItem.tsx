import React from "react";
import { Link } from "react-router-dom";

type DropdownItemProps = {
  tag?: "a" | "button" | "div";
  href?: string; // For links
  onClick?: () => void; // For buttons
  onItemClick?: () => void; // Additional click handler (e.g., closing dropdown)
  className?: string;
  children: React.ReactNode;
};

export const DropdownItem: React.FC<DropdownItemProps> = ({
  tag = "button",
  href,
  onClick,
  onItemClick,
  className = "",
  children,
}) => {
  const handleClick = () => {
    if (onClick) onClick();
    if (onItemClick) onItemClick();
  };

  const baseClasses = `block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/5 ${className}`;

  if (tag === "a" && href) {
    return (
      <Link to={href} className={baseClasses} onClick={onItemClick}>
        {children}
      </Link>
    );
  }

  return (
    <button onClick={handleClick} className={baseClasses}>
      {children}
    </button>
  );
};
