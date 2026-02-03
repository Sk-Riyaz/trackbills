
import { Dropdown } from "../ui/dropdown/Dropdown";
import { DropdownItem } from "../ui/dropdown/DropdownItem";
import { useState } from "react";
import { UserCircleIcon } from "../../icons";

export default function UserDropdown() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2"
      >
        <span className="flex items-center justify-center w-10 h-10 rounded-full bg-brand-100 text-brand-500">
            <UserCircleIcon className="w-6 h-6" />
        </span>
        <span className="hidden text-sm font-medium text-gray-700 dark:text-gray-200 lg:block">
          Admin User
        </span>
      </button>
       <Dropdown isOpen={isOpen} onClose={() => setIsOpen(false)} className="w-48 right-0 p-2">
         <DropdownItem onItemClick={() => setIsOpen(false)}>My Profile</DropdownItem>
         <DropdownItem onItemClick={() => setIsOpen(false)}>Settings</DropdownItem>
         <DropdownItem onItemClick={() => setIsOpen(false)} href="/signin">Sign Out</DropdownItem>
       </Dropdown>
    </div>
  );
}
