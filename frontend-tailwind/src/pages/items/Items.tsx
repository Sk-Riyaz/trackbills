import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import itemService, { type Item } from '../../services/itemService';
import Modal from '../../components/ui/modal';
import GlobalSpinner from '../../components/ui/GlobalSpinner';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import {
  Package,
  Plus,
  Upload,
  Download,
  Search,
  Pencil,
  Trash2,
  ChevronRight,
  ChevronDown,
  AlertTriangle
} from 'lucide-react';

export default function Items() {
  const navigate = useNavigate();
  const [items, setItems] = useState<Item[]>([]);
  const [filter, setFilter] = useState({
    search: ''
  });

  // Modal states
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  // Loading state handled by GlobalSpinner via interceptors, 
  // but we might want local loading state for initial fetch if needed.
  // Using GlobalSpinner checks mostly.

  useEffect(() => {
    fetchItems();
  }, [filter.search]); 

  const fetchItems = async () => {
    try {
      const data = await itemService.getItems(filter.search || undefined);
      setItems(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error('Error fetching items:', err);
      // Ideally show error toast
    }
  };

  const handleDeleteClick = (item: Item, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedItem(item);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedItem) return;
    try {
      await itemService.deleteItem(selectedItem.id);
      setDeleteModalOpen(false);
      setSelectedItem(null);
      fetchItems();
    } catch (err: any) {
      alert('Failed to delete item: ' + (err.response?.data?.detail || err.message));
    }
  };

  const toggleRowExpansion = (itemId: number) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  const getStockStatus = (item: Item) => {
    const stock = Number(item.current_stock || 0);
    const minStock = Number(item.min_stock_qty || 0);

    if (stock <= 0) return { label: 'Out of Stock', color: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400' };
    if (stock <= minStock) return { label: 'Low Stock', color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400' };
    return { label: 'In Stock', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400' };
  };

  return (
    <>
      <GlobalSpinner />
      
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white flex items-center gap-2">
              <Package className="h-8 w-8 text-blue-600 dark:text-blue-400" />
              Items
            </h1>
            <p className="text-gray-500 dark:text-gray-400">Manage your inventory items</p>
          </div>
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <Button onClick={() => navigate('/items/new')}>
              <Plus className="mr-2 h-4 w-4" /> Add Item
            </Button>
            <Button variant="outline" onClick={() => navigate('/items/bulk')}>
              <Upload className="mr-2 h-4 w-4" /> Bulk Import
            </Button>
            <Button variant="outline">
              <Download className="mr-2 h-4 w-4" /> Export
            </Button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
          <Input
            className="pl-9 max-w-md"
            placeholder="Search by name or code..."
            value={filter.search}
            onChange={(e) => setFilter({ ...filter, search: e.target.value })}
          />
        </div>

        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 border rounded-xl border-dashed border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50">
            <Package className="h-12 w-12 text-gray-300 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white">No items found</h3>
            <p className="text-sm text-gray-500 mb-4">Start by adding your first inventory item</p>
            <Button onClick={() => navigate('/items/new')}>
              <Plus className="mr-2 h-4 w-4" /> Add Item
            </Button>
          </div>
        ) : (
          <div className="rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Purchase Price</TableHead>
                  <TableHead>Sale Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item) => {
                  const stockStatus = getStockStatus(item);
                  return (
                    <TableRow 
                      key={item.id} 
                      className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50"
                      onClick={() => navigate(`/items/${item.id}`)}
                    >
                      <TableCell>
                        <div className="font-medium text-gray-900 dark:text-white">{item.name}</div>
                        {item.description && (
                          <div className="text-sm text-gray-500 truncate max-w-[200px]">{item.description}</div>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{item.code || '-'}</TableCell>
                      <TableCell>{item.unit?.name || '-'}</TableCell>
                      <TableCell 
                        onClick={(e) => {
                          if (item.categories && item.categories.length > 2) {
                            e.stopPropagation();
                            toggleRowExpansion(item.id);
                          }
                        }}
                      >
                        <div className="flex flex-wrap gap-1 items-center">
                          {item.categories && item.categories.length > 0 ? (
                            <>
                              {item.categories
                                .slice(0, expandedRows.has(item.id) ? item.categories.length : 2)
                                .map((category, idx) => (
                                  <span 
                                    key={idx} 
                                    className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                                  >
                                    {category.name}
                                  </span>
                                ))}
                              {item.categories.length > 2 && (
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleRowExpansion(item.id);
                                  }}
                                  className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800"
                                >
                                  {expandedRows.has(item.id) ? (
                                    <><ChevronDown className="h-3 w-3 mr-1" /> less</>
                                  ) : (
                                    <><ChevronRight className="h-3 w-3 mr-1" /> {item.categories.length - 2} more</>
                                  )}
                                </button>
                              )}
                            </>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${stockStatus.color}`}>
                          {Number(item.current_stock || 0).toFixed(2)}
                        </span>
                      </TableCell>
                      <TableCell>₹{Number(item.purchase_price || 0).toFixed(2)}</TableCell>
                      <TableCell>₹{Number(item.sale_price || 0).toFixed(2)}</TableCell>
                      <TableCell>
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${stockStatus.color}`}>
                          {stockStatus.label}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/items/${item.id}`);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon"
                            className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                            onClick={(e) => handleDeleteClick(item, e)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

      </div>

      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Item"
        width="md"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-amber-600 bg-amber-50 p-3 rounded-lg dark:bg-amber-900/20 dark:text-amber-400">
            <AlertTriangle className="h-5 w-5 flex-shrink-0" />
            <p className="text-sm">
              This action cannot be undone. This will permanently delete the item
              <span className="font-semibold"> {selectedItem?.name}</span>.
            </p>
          </div>
          
          <div className="flex justify-end gap-3 mt-6">
            <Button variant="outline" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteConfirm}>
              Delete
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
