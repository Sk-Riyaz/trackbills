import { useState, useEffect } from 'react';
import categoryService, { type Category, type CategoryInput } from '../../services/categoryService';
import unitService, { type Unit, type UnitInput } from '../../services/unitService';
import Modal from '../../components/ui/modal';
import GlobalSpinner from '../../components/ui/GlobalSpinner';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import {
  Pencil,
  Trash2,
  Plus,
  Save,
  Layers,
  Ruler,
  AlertTriangle
} from 'lucide-react';

export default function MasterData() {
  // Categories state
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryName, setCategoryName] = useState('');
  const [categoryDescription, setCategoryDescription] = useState('');
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  // Units state
  const [units, setUnits] = useState<Unit[]>([]);
  const [unitName, setUnitName] = useState('');
  const [unitShortName, setUnitShortName] = useState('');
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);

  // Common state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<Category | Unit | null>(null);
  const [deleteType, setDeleteType] = useState<'category' | 'unit' | ''>('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [categoriesData, unitsData] = await Promise.all([
        categoryService.getCategories(),
        unitService.getUnits()
      ]);
      setCategories(Array.isArray(categoriesData) ? categoriesData : categoriesData.results || []);
      setUnits(Array.isArray(unitsData) ? unitsData : unitsData.results || []);
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  // Category handlers
  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data: CategoryInput = { name: categoryName, description: categoryDescription };
      if (editingCategory) {
        await categoryService.updateCategory(editingCategory.id, data);
      } else {
        await categoryService.createCategory(data);
      }
      setCategoryName('');
      setCategoryDescription('');
      setEditingCategory(null);
      fetchData();
    } catch (err: any) {
      alert('Error saving category: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category);
    setCategoryName(category.name);
    setCategoryDescription(category.description || '');
  };

  const handleCancelCategoryEdit = () => {
    setEditingCategory(null);
    setCategoryName('');
    setCategoryDescription('');
  };

  // Unit handlers
  const handleUnitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data: UnitInput = { name: unitName, short_name: unitShortName };
      if (editingUnit) {
        await unitService.updateUnit(editingUnit.id, data);
      } else {
        await unitService.createUnit(data);
      }
      setUnitName('');
      setUnitShortName('');
      setEditingUnit(null);
      fetchData();
    } catch (err: any) {
      alert('Error saving unit: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleEditUnit = (unit: Unit) => {
    setEditingUnit(unit);
    setUnitName(unit.name);
    setUnitShortName(unit.short_name || '');
  };

  const handleCancelUnitEdit = () => {
    setEditingUnit(null);
    setUnitName('');
    setUnitShortName('');
  };

  // Delete handlers
  const handleDeleteClick = (item: Category | Unit, type: 'category' | 'unit') => {
    setItemToDelete(item);
    setDeleteType(type);
    setDeleteModalOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!itemToDelete) return;

    try {
      if (deleteType === 'category') {
        await categoryService.deleteCategory(itemToDelete.id);
      } else {
        await unitService.deleteUnit(itemToDelete.id);
      }
      setDeleteModalOpen(false);
      setItemToDelete(null);
      setDeleteType('');
      fetchData();
    } catch (err: any) {
      alert(`Failed to delete ${deleteType}: ` + (err.response?.data?.detail || err.message));
    }
  };

  return (
    <>
      <GlobalSpinner />
      
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">Master Data</h1>
          <p className="text-gray-500 dark:text-gray-400">Manage categories and units for your items</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Categories Section */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-2 mb-4 pb-4 border-b border-gray-100 dark:border-gray-800">
              <Layers className="h-5 w-5 text-blue-600 dark:text-blue-400" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Categories</h2>
            </div>

            <form onSubmit={handleCategorySubmit} className="space-y-4 mb-6">
              <div className="space-y-2">
                <Label htmlFor="categoryName">Category Name</Label>
                <Input
                  id="categoryName"
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder="Enter category name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="categoryDescription">Description (optional)</Label>
                <Textarea
                  id="categoryDescription"
                  value={categoryDescription}
                  onChange={(e) => setCategoryDescription(e.target.value)}
                  placeholder="Category description"
                  rows={2}
                />
              </div>
              <div className="flex justify-end gap-2">
                {editingCategory && (
                  <Button type="button" variant="outline" onClick={handleCancelCategoryEdit}>
                    Cancel
                  </Button>
                )}
                <Button type="submit">
                  {editingCategory ? <Save className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
                  {editingCategory ? 'Update' : 'Add Category'}
                </Button>
              </div>
            </form>

            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-6">
                        No categories yet. Add one above!
                      </TableCell>
                    </TableRow>
                  ) : (
                    categories.map((category) => (
                      <TableRow key={category.id}>
                        <TableCell className="font-medium">{category.name}</TableCell>
                        <TableCell className="text-gray-500">{category.description || '-'}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditCategory(category)}
                              className="h-8 w-8 text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteClick(category, 'category')}
                              className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          {/* Units Section */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center gap-2 mb-4 pb-4 border-b border-gray-100 dark:border-gray-800">
              <Ruler className="h-5 w-5 text-purple-600 dark:text-purple-400" />
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Units of Measure</h2>
            </div>

            <form onSubmit={handleUnitSubmit} className="space-y-4 mb-6">
              <div className="space-y-2">
                <Label htmlFor="unitName">Unit Name</Label>
                <Input
                  id="unitName"
                  value={unitName}
                  onChange={(e) => setUnitName(e.target.value)}
                  placeholder="Unit name (e.g., Kilogram)"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="unitShortName">Short Name (optional)</Label>
                <Input
                  id="unitShortName"
                  value={unitShortName}
                  onChange={(e) => setUnitShortName(e.target.value)}
                  placeholder="e.g., kg"
                  maxLength={10}
                />
              </div>
              <div className="flex justify-end gap-2">
                {editingUnit && (
                  <Button type="button" variant="outline" onClick={handleCancelUnitEdit}>
                    Cancel
                  </Button>
                )}
                <Button type="submit">
                  {editingUnit ? <Save className="mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
                  {editingUnit ? 'Update' : 'Add Unit'}
                </Button>
              </div>
            </form>

            <div className="border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Short Name</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {units.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={3} className="text-center text-gray-500 py-6">
                        No units yet. Add one above!
                      </TableCell>
                    </TableRow>
                  ) : (
                    units.map((unit) => (
                      <TableRow key={unit.id}>
                        <TableCell className="font-medium">{unit.name}</TableCell>
                        <TableCell className="text-gray-500">{unit.short_name || '-'}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleEditUnit(unit)}
                              disabled={unit.is_editable === false}
                              className={`h-8 w-8 ${unit.is_editable === false ? 'opacity-50 cursor-not-allowed' : 'text-blue-600 hover:text-blue-700 hover:bg-blue-50'}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteClick(unit, 'unit')}
                              disabled={unit.is_deletable === false}
                              className={`h-8 w-8 ${unit.is_deletable === false ? 'opacity-50 cursor-not-allowed' : 'text-red-600 hover:text-red-700 hover:bg-red-50'}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title={`Delete ${deleteType === 'category' ? 'Category' : 'Unit'}`}
        width="md"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 text-amber-600 bg-amber-50 p-3 rounded-lg dark:bg-amber-900/20 dark:text-amber-400">
            <AlertTriangle className="h-5 w-5 flex-shrink-0" />
            <p className="text-sm">
              This action cannot be undone. This will permanently delete the 
              <span className="font-semibold"> {itemToDelete?.name}</span> {deleteType}.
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
