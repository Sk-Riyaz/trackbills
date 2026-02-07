import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../services/api";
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

interface Party {
  id: number;
  name: string;
  contact_no: string;
  email: string;
  balance: number;
  balance_status: string;
}

export default function Parties() {
  const navigate = useNavigate();
  const [parties, setParties] = useState<Party[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchParties = async (search = "") => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get("/parties/", {
        params: { search },
      });
      // Handle pagination result or direct array
      const data = response.data.results || response.data;
      setParties(data);
    } catch (err: any) {
      console.error("Error fetching parties:", err);
      setError("Failed to load parties. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchParties(searchTerm);
    }, 500);

    return () => clearTimeout(delayDebounceFn);
  }, [searchTerm]);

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
            <Button variant="outline" disabled>
              <BoxIcon className="mr-2 h-4 w-4" />
              BULK ADD
            </Button>
            <Button variant="outline" disabled>
              <DownloadIcon className="mr-2 h-4 w-4 rotate-180" />
              IMPORT
            </Button>
            <Button variant="outline" disabled>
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
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-3">
            <Button variant="default" className="h-[46px]" onClick={() => fetchParties(searchTerm)}>SEARCH</Button>
            <Button variant="outline" className="h-[46px] text-gray-600" onClick={() => setSearchTerm("")}>CLEAR</Button>
          </div>
        </div>
        
        {error && (
            <div className="p-4 text-sm text-red-500 bg-red-50 border border-red-200 rounded-lg dark:bg-red-900/10 dark:text-red-400 dark:border-red-900/20">
                {error}
            </div>
        )}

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
              {loading ? (
                 <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-gray-500">
                        Loading parties...
                    </TableCell>
                 </TableRow>
              ) : parties.length === 0 ? (
                 <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center text-gray-500">
                        No parties found. Add your first party!
                    </TableCell>
                 </TableRow>
              ) : (
                parties.map((party) => (
                  <TableRow key={party.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.03]">
                    <TableCell>
                      <div className="font-medium text-gray-900 dark:text-white text-base">
                        {party.name}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {party.email}
                      </div>
                    </TableCell>
                    <TableCell className="text-gray-700 dark:text-gray-300">
                      {party.contact_no}
                    </TableCell>
                    <TableCell className={`font-medium text-base ${party.balance >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                      ₹{Math.abs(party.balance).toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <Badge className={`${party.balance >= 0 ? "bg-green-100 text-green-700 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400" : "bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400"}`}>
                        {party.balance_status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <div className="text-right text-gray-500 dark:text-gray-400 text-sm font-medium">
          Total Parties: {parties.length}
        </div>
      </div>
    </div>
  );
}
