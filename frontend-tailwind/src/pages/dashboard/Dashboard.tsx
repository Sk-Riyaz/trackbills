
import { useNavigate } from "react-router-dom";
import {
  Users,
  Package,
  DollarSign,
  BarChart3,
  Book,
  Palette,
} from "lucide-react";

const Dashboard = () => {
  const navigate = useNavigate();

  const menuItems = [
    {
      title: "Parties",
      description: "Manage customers & suppliers",
      icon: <Users className="w-8 h-8 text-blue-600 mb-3" />,
      path: "/parties",
    },
    {
      title: "Items",
      description: "Track inventory & stock",
      icon: <Package className="w-8 h-8 text-blue-500 mb-3" />,
      path: "/items",
    },
    {
      title: "Transactions",
      description: "Record sales & purchases",
      icon: <DollarSign className="w-8 h-8 text-blue-600 mb-3" />,
      path: "/transactions", // Assuming this route exists or will be created
    },
    {
      title: "Reports",
      description: "Profit & Loss Analysis",
      icon: <BarChart3 className="w-8 h-8 text-blue-500 mb-3" />,
      path: "/reports",
    },
    {
      title: "Master Data",
      description: "Categories & Units",
      icon: <Book className="w-8 h-8 text-blue-600 mb-3" />,
      path: "/master-data",
    },
    {
      title: "UI Components",
      description: "View component library",
      icon: <Palette className="w-8 h-8 text-blue-500 mb-3" />,
      path: "/ui-showcase", // Assuming this route exists or will be created
    },
  ];

  return (
    <div className="flex flex-col items-center justify-center min-h-[80vh] px-4">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-normal text-black mb-4">
          Welcome to TrackBills
        </h1>
        <p className="text-gray-500 text-lg">
          Complete business management solution for inventory, parties, and transactions
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl w-full">
        {menuItems.map((item, index) => (
          <div
            key={index}
            onClick={() => navigate(item.path)}
            className={`
                bg-gray-50/50 hover:bg-white
                border border-gray-100/50 hover:border-gray-200
                rounded-lg p-8
                flex flex-col items-center text-center
                cursor-pointer transition-all duration-300
                shadow-sm hover:shadow-md
                ${item.title === 'UI Components' ? 'ring-2 ring-blue-500 ring-offset-2' : ''}
            `}
          >
            {item.icon}
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {item.title}
            </h3>
            <p className="text-sm text-gray-500">
              {item.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Dashboard;
