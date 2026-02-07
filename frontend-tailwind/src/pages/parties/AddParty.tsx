import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import api from "../../services/api";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import { ArrowLeftIcon } from "../../icons";

interface PartyFormData {
  name: string;
  contact_number: string;
  email: string;
  gstin: string;
  address: string;
  credit_limit: number;
  opening_balance: number;
}

export default function AddParty() {
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);
  
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PartyFormData>({
    defaultValues: {
      name: "",
      contact_number: "",
      email: "",
      gstin: "",
      address: "",
      credit_limit: 0,
      opening_balance: 0,
    },
  });

  const onSubmit = async (data: PartyFormData) => {
    setSubmitError(null);
    try {
      const payload = {
        ...data,
        contact_no: data.contact_number, // Map to backend expected field
      };
      
      await api.post('/parties/', payload);
      navigate('/parties');
    } catch (error: any) {
      console.error("Error creating party:", error);
      if (error.response?.data) {
        const backendErrors = error.response.data;
        // Handle field-specific errors
        Object.keys(backendErrors).forEach((key) => {
           if (key === 'contact_no') {
             setError('contact_number', { message: backendErrors[key] });
           } else if (key in data) {
             // @ts-ignore - dynamic key access
             setError(key as keyof PartyFormData, { message: backendErrors[key] });
           } else {
             setSubmitError(typeof backendErrors[key] === 'string' ? backendErrors[key] : JSON.stringify(backendErrors[key]));
           }
        });
        
        if (backendErrors.detail) {
             setSubmitError(backendErrors.detail);
        }
      } else {
        setSubmitError("Failed to create party. Please try again.");
      }
    }
  };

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

        {submitError && (
          <div className="p-4 text-sm text-red-500 bg-red-50 border border-red-200 rounded-lg dark:bg-red-900/10 dark:text-red-400 dark:border-red-900/20">
            {submitError}
          </div>
        )}

        {/* Form Content */}
        <div className="p-6 bg-white rounded-xl border border-gray-200 dark:bg-gray-900 dark:border-gray-800 shadow-sm">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Name <span className="text-red-500">*</span></Label>
                <Input
                  {...register("name", { required: "Name is required" })}
                  className="bg-gray-50/50"
                  placeholder="Enter party name"
                />
                {errors.name && (
                  <p className="text-sm text-red-500">{errors.name.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>Contact Number <span className="text-red-500">*</span></Label>
                <Input
                  {...register("contact_number", {
                    required: "Contact number is required",
                    pattern: {
                      value: /^[0-9]{10}$/,
                      message: "Contact number must be exactly 10 digits",
                    },
                  })}
                  type="number"
                  className="bg-gray-50/50"
                  placeholder="Enter contact number"
                  minLength={10}
                  maxLength={10}
                />
                {errors.contact_number && (
                  <p className="text-sm text-red-500">{errors.contact_number.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  {...register("email", {
                    pattern: {
                      value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                      message: "Invalid email address",
                    },
                  })}
                  className="bg-gray-50/50"
                  placeholder="Enter email address"
                />
                 {errors.email && (
                  <p className="text-sm text-red-500">{errors.email.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label>GSTIN</Label>
                <Input
                  {...register("gstin")}
                  className="bg-gray-50/50"
                  placeholder="Enter GSTIN"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Address</Label>
              <Textarea
                {...register("address")}
                className="min-h-[80px] bg-gray-50/50"
                placeholder="Enter full address"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>Credit Limit (₹)</Label>
                <Input
                  type="number"
                  {...register("credit_limit", { valueAsNumber: true })}
                  className="bg-gray-50/50"
                  onKeyDown={(e) => {
                    if (["e", "E", "+", "-"].includes(e.key)) {
                      e.preventDefault();
                    }
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label>Opening Balance (₹)</Label>
                <Input
                  type="number"
                  {...register("opening_balance", { valueAsNumber: true })}
                  className="bg-gray-50/50"
                  onKeyDown={(e) => {
                    if (["e", "E", "+"].includes(e.key)) {
                      e.preventDefault();
                    }
                  }}
                />
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Positive = To Receive, Negative = To Pay
                </p>
              </div>
            </div>

            <div className="pt-6 flex gap-4">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-blue-600 hover:bg-blue-700 text-white min-w-[140px] uppercase font-bold text-sm tracking-wide"
              >
                {isSubmitting ? "Creating..." : "Create Party"}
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
