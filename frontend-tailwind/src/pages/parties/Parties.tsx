
import { Button } from "../../components/ui/button";
import { Badge } from "../../components/ui/badge";
import { Input } from "../../components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  GroupIcon,
  PlusIcon,
  DownloadIcon,
  SearchIcon,
  BoxIcon,
} from "../../icons";

import { useNavigate } from "react-router-dom";

export default function Parties() {
  const navigate = useNavigate();
  return (
    <div className="p-6">
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="flex items-center gap-2 text-2xl font-bold text-gray-800 dark:text-white">
              <GroupIcon className="w-8 h-8" />
              Parties
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">
              Manage your customers and suppliers
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button variant="default" onClick={() => navigate("/parties/add-party")}>
              <PlusIcon className="mr-2 h-4 w-4" />
              ADD PARTY
            </Button>
            <Button variant="outline">
              <BoxIcon className="mr-2 h-4 w-4" />
              BULK ADD
            </Button>
            <Button variant="outline">
              <DownloadIcon className="mr-2 h-4 w-4 rotate-180" />
              IMPORT
            </Button>
            <Button variant="outline">
              <DownloadIcon className="mr-2 h-4 w-4" />
              EXPORT
            </Button>
          </div>
        </div>

        {/* Search */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
              <SearchIcon className="w-5 h-5" />
            </span>
            <Input
              type="text"
              placeholder="Search by name, contact, or email..."
              className="pl-10 h-[46px]"
            />
          </div>
          <div className="flex gap-3">
            <Button variant="default" className="h-[46px]">SEARCH</Button>
            <Button variant="outline" className="h-[46px] text-gray-600">CLEAR</Button>
          </div>
        </div>

        {/* Table */}
        <div className="border border-gray-200 rounded-xl bg-white overflow-hidden dark:bg-gray-900 dark:border-gray-800 shadow-sm">
          <Table>
            <TableHeader className="bg-gray-50 dark:bg-gray-800">
              <TableRow>
                <TableHead className="w-[300px] font-bold text-gray-700 dark:text-gray-400">Name</TableHead>
                <TableHead className="font-bold text-gray-700 dark:text-gray-400">Contact</TableHead>
                <TableHead className="font-bold text-gray-700 dark:text-gray-400">Balance</TableHead>
                <TableHead className="font-bold text-gray-700 dark:text-gray-400">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow className="hover:bg-gray-50 dark:hover:bg-white/[0.03]">
                <TableCell>
                  <div className="font-medium text-gray-900 dark:text-white text-base">
                    dfggdg
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    dfgdgdg@gmail.com
                  </div>
                </TableCell>
                <TableCell className="text-gray-700 dark:text-gray-300">
                  9398327483
                </TableCell>
                <TableCell className="text-green-600 font-medium dark:text-green-400 text-base">
                  ₹45345354.00
                </TableCell>
                <TableCell>
                  <Badge className="bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400">
                    To Receive
                  </Badge>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
        <div className="text-right text-gray-500 dark:text-gray-400 text-sm font-medium">
          Total Parties: 1
        </div>
      </div>
    </div>
  );
}
