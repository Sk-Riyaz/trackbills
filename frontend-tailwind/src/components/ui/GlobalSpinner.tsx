import { useLoading } from '../../context/LoadingContext';
import { Loader2 } from 'lucide-react';

const GlobalSpinner = () => {
  const { isLoading } = useLoading();

  if (!isLoading) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm transition-opacity">
      <div className="bg-white p-4 rounded-full shadow-lg dark:bg-gray-800">
        <Loader2 className="w-10 h-10 text-blue-600 animate-spin dark:text-blue-400" />
      </div>
    </div>
  );
};

export default GlobalSpinner;
