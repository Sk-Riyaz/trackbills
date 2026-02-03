
import { useNavigate } from "react-router-dom";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import { ArrowLeftIcon } from "../../icons";

export default function AddParty() {
  const navigate = useNavigate();

  return (
    <div className="p-6">
      <div className="flex flex-col gap-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeftIcon className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-800 dark:text-white">
              Add New Party
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mt-1">
              Create a new customer or supplier
            </p>
          </div>
        </div>

        {/* Form Content */}
        <div className="p-6 bg-white rounded-xl border border-gray-200 dark:bg-gray-900 dark:border-gray-800 shadow-sm">
          <form className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Name <span className="text-red-500">*</span></Label>
                <Input className="bg-gray-50/50" />
              </div>
              <div className="space-y-2">
                <Label>Contact Number</Label>
                <Input className="bg-gray-50/50" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Email</Label>
                <Input className="bg-gray-50/50" />
              </div>
              <div className="space-y-2">
                <Label>GSTIN</Label>
                <Input className="bg-gray-50/50" />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Address</Label>
              <Textarea
                className="min-h-[80px] bg-gray-50/50"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Credit Limit (₹)</Label>
                <Input defaultValue="0" className="bg-gray-50/50" />
              </div>
              <div className="space-y-2">
                <Label>Opening Balance (₹)</Label>
                <Input defaultValue="0" className="bg-gray-50/50" />
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Positive = To Receive, Negative = To Pay
                </p>
              </div>
            </div>

            <div className="pt-6 flex gap-4">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white min-w-[140px] uppercase font-bold text-sm tracking-wide">
                Create Party
              </Button>
              <Button
                variant="outline"
                type="button"
                onClick={() => navigate(-1)}
                className="min-w-[100px] border-gray-300 text-gray-600 hover:bg-gray-50 uppercase font-bold text-sm tracking-wide"
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
