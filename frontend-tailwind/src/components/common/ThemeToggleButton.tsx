import React from "react";

export const ThemeToggleButton: React.FC = () => {
  return (
    <button className="flex items-center justify-center w-10 h-10 text-gray-700 rounded-full hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800">
      <span className="sr-only">Toggle theme</span>
      {/* Placeholder icon */}
       ☀️
    </button>
  );
};
