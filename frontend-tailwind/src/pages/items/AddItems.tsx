
import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import itemService from '../../services/itemService';
import type { Item, ItemInput } from '../../services/itemService';
import unitService, { type Unit } from '../../services/unitService';
import categoryService, { type Category } from '../../services/categoryService';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Checkbox } from '../../components/ui/checkbox';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead, // using TableHead instead of th
  TableHeader,
  TableRow,
} from '../../components/ui/table';
import {
  Loader2,
  Save,
  Plus,
  Trash2,
  Info,
  ChevronLeft
} from 'lucide-react';
import GlobalSpinner from '../../components/ui/GlobalSpinner';

// Type for recipe ingredient in form state
interface RecipeIngredient {
  raw_material: number | ''; // ID of raw material item
  quantity_needed: string;
}

// Extended form data interface
interface ItemFormData {
  name: string;
  code: string;
  description: string;
  unit: Unit | null;
  categories: Category[];
  purchase_price: string;
  sale_price: string;
  sale_discount_percentage: string;
  sale_discount_amount: string;
  opening_stock: string;
  min_stock_qty: string;
  is_manufacturing: boolean;
  is_batch_tracking: boolean;
  recipe: {
    ingredients: RecipeIngredient[];
    description: string;
    is_active: boolean;
  };
}

export default function AddItems() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  // Form state
  // Basic structure matches ItemForm.jsx but typed
  const [formData, setFormData] = useState<ItemFormData>({
    name: '',
    code: '',
    description: '',
    unit: null,
    categories: [],
    purchase_price: '0',
    sale_price: '0',
    sale_discount_percentage: '0',
    sale_discount_amount: '0',
    opening_stock: '0',
    min_stock_qty: '0',
    is_manufacturing: false,
    is_batch_tracking: false,
    recipe: {
      ingredients: [],
      description: '',
      is_active: true
    }
  });

  const [allItems, setAllItems] = useState<Item[]>([]);
  
  // Dropdown data
  const [units, setUnits] = useState<Unit[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  // UI state
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');

  // Styles for Select to match Input
  const selectClass = "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm";

  useEffect(() => {
    const loadData = async () => {
      setInitialLoading(true);
      try {
        // Always load dropdown data first
        const { units: fetchedUnits, categories: fetchedCategories } = await fetchDropdownData();
        // Then load item data if editing
        if (isEdit) {
          await fetchItem(fetchedUnits, fetchedCategories);
        }
        await fetchAllItems();
      } finally {
        setInitialLoading(false);
      }
    };
    loadData();
  }, [id]);

  const fetchDropdownData = async () => {
    try {
      const [unitsData, categoriesData] = await Promise.all([
        unitService.getUnits(),
        categoryService.getCategories()
      ]);
      const fetchedUnits = Array.isArray(unitsData) ? unitsData : unitsData.results || [];
      const fetchedCategories = Array.isArray(categoriesData) ? categoriesData : categoriesData.results || [];

      setUnits(fetchedUnits);
      setCategories(fetchedCategories);

      // Set default unit for new items (not editing)
      if (!isEdit && fetchedUnits.length > 0) {
        const defaultUnit = fetchedUnits.find((unit: Unit) => unit.name === 'Unit');
        if (defaultUnit) {
          setFormData(prev => ({ ...prev, unit: defaultUnit }));
        }
      }

      return { units: fetchedUnits, categories: fetchedCategories };
    } catch (err) {
      console.error('Error fetching dropdown data:', err);
      return { units: [], categories: [] };
    }
  };

  const fetchAllItems = async () => {
    try {
      const data = await itemService.getItems();
      setAllItems(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error('Error fetching all items:', err);
    }
  };

  const fetchItem = async (fetchedUnits: Unit[], fetchedCategories: Category[]) => {
    try {
      const data = await itemService.getItem(Number(id));

      // Transform unit ID to unit object
      let unitObject = null;
      if (data.unit) {
        if (typeof data.unit === 'object') {
            // @ts-ignore - backend might return object or id
            unitObject = data.unit;
        } else {
            // @ts-ignore
            unitObject = fetchedUnits.find(u => u.id === data.unit) || null;
        }
      }

      // Transform category IDs to category objects
      let categoryObjects: Category[] = [];
      if (data.categories && Array.isArray(data.categories)) {
        categoryObjects = data.categories
          .map((cat: any) => {
            if (typeof cat === 'object') {
              return cat;
            } else {
              return fetchedCategories.find(c => c.id === cat);
            }
          })
          .filter((cat): cat is Category => cat !== undefined);
      }

      setFormData({
        name: data.name || '',
        code: data.code || '',
        description: data.description || '',
        unit: unitObject,
        categories: categoryObjects,
        purchase_price: String(data.purchase_price || '0'),
        sale_price: String(data.sale_price || '0'),
        sale_discount_percentage: String(data.sale_discount_percentage || '0'),
        sale_discount_amount: String(data.sale_discount_amount || '0'),
        opening_stock: String(data.current_stock || '0'), // Mapping current_stock to opening_stock for display per logic? ItemForm uses opening_stock
        min_stock_qty: String(data.min_stock_qty || '0'),
        is_manufacturing: data.is_manufacturing || false,
        is_batch_tracking: false, // data.is_batch_tracking missing in Item interface? Assuming false for now or ignore
        // @ts-ignore - recipe might not be fully typed in Item interface yet or matches structure
        recipe: data.recipe || {
          ingredients: [],
          description: '',
          is_active: true
        }
      });
    } catch (err) {
      setSubmitError('Failed to load item data');
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleUnitChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const unitId = parseInt(e.target.value);
    const selectedUnit = units.find(u => u.id === unitId) || null;
    setFormData(prev => ({ ...prev, unit: selectedUnit }));
    if (errors.unit) {
      setErrors(prev => ({ ...prev, unit: '' }));
    }
  };

  const handleCategoryToggle = (categoryId: number) => {
    setFormData(prev => {
      const isSelected = prev.categories.some(c => c.id === categoryId);
      if (isSelected) {
        return {
          ...prev,
          categories: prev.categories.filter(c => c.id !== categoryId)
        };
      } else {
        const category = categories.find(c => c.id === categoryId);
        if (category) {
          return {
            ...prev,
            categories: [...prev.categories, category]
          };
        }
        return prev;
      }
    });
  };

  const handleCheckboxChange = (checked: boolean, name: string) => {
    setFormData(prev => ({
      ...prev,
      [name]: checked
    }));
  };

  const handleRecipeIngredientChange = (index: number, field: keyof RecipeIngredient, value: string | number) => {
    setFormData(prev => {
      const newIngredients = [...prev.recipe.ingredients];
      newIngredients[index] = { ...newIngredients[index], [field]: value };
      return {
        ...prev,
        recipe: { ...prev.recipe, ingredients: newIngredients }
      };
    });
  };

  const addRecipeIngredient = () => {
    setFormData(prev => ({
      ...prev,
      recipe: {
        ...prev.recipe,
        ingredients: [...prev.recipe.ingredients, { raw_material: '', quantity_needed: '1' }]
      }
    }));
  };

  const removeRecipeIngredient = (index: number) => {
    setFormData(prev => ({
      ...prev,
      recipe: {
        ...prev.recipe,
        ingredients: prev.recipe.ingredients.filter((_, i) => i !== index)
      }
    }));
  };

  const totalRecipeCost = useMemo(() => {
    if (!formData.recipe?.ingredients) return 0;
    return formData.recipe.ingredients.reduce((total, ing) => {
      const rawMaterialId = typeof ing.raw_material === 'object' ? (ing.raw_material as any).id : Number(ing.raw_material);
      const selectedItem = allItems.find(item => item.id === rawMaterialId);
      const price = parseFloat(String(selectedItem?.purchase_price || 0));
      const quantity = parseFloat(ing.quantity_needed || '0');
      return total + (price * quantity);
    }, 0);
  }, [formData.recipe.ingredients, allItems]);

  useEffect(() => {
    if (formData.is_manufacturing) {
      const formattedCost = totalRecipeCost.toFixed(2);
      if (formData.purchase_price !== formattedCost) {
        setFormData(prev => ({
          ...prev,
          purchase_price: formattedCost
        }));
      }
    }
  }, [formData.is_manufacturing, totalRecipeCost, formData.purchase_price]);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Item name is required';
    }

    if (!formData.unit) {
      newErrors.unit = 'Please select a unit';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setSubmitError('');

    try {
      // usage loose typing to match ItemForm.jsx structure exactly
      const payload: any = {
        name: formData.name,
        code: formData.code || null,
        description: formData.description || null,
        unit: formData.unit?.id || null, // ItemForm uses 'unit' with ID
        categories: formData.categories // ItemForm uses 'categories' with list of IDs
            .filter(c => c && c.id)
            .map(c => c.id),
        purchase_price: parseFloat(formData.purchase_price) || 0,
        sale_price: parseFloat(formData.sale_price) || 0,
        sale_discount_percentage: parseFloat(formData.sale_discount_percentage) || 0,
        sale_discount_amount: parseFloat(formData.sale_discount_amount) || 0,
        opening_stock: parseFloat(formData.opening_stock) || 0,
        min_stock_qty: parseFloat(formData.min_stock_qty) || 0,
        is_manufacturing: formData.is_manufacturing,
        is_batch_tracking: formData.is_batch_tracking,
        recipe: formData.is_manufacturing ? {
          ...formData.recipe,
          ingredients: formData.recipe.ingredients.map(ing => ({
            raw_material: typeof ing.raw_material === 'object' ? (ing.raw_material as any).id : Number(ing.raw_material),
            quantity_needed: parseFloat(ing.quantity_needed)
          })).filter(ing => ing.raw_material && ing.quantity_needed > 0)
        } : null
      };

      console.log('Submitting payload:', payload);

      if (isEdit && id) {
        await itemService.updateItem(Number(id), payload);
      } else {
        await itemService.createItem(payload);
      }

      navigate('/items');
    } catch (err: any) {
      console.error("Submit Error Full Object:", err);
      console.error("Submit Error Response Data:", err.response?.data);
      const errorData = err.response?.data;
      if (errorData && typeof errorData === 'object') {
        // Map backend errors to form errors
        // Might need flattening if nested
        setErrors(prev => ({...prev, ...errorData})); // simplistic mapping
        setSubmitError('Please correct the errors below');
      } else {
        setSubmitError(errorData?.detail || 'Failed to save item');
      }
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="flex justify-center items-center h-screen">
         <GlobalSpinner />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-10">
      <div className="flex items-center gap-4 border-b border-gray-200 dark:border-gray-800 pb-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/items')}>
             <ChevronLeft className="h-5 w-5" />
        </Button>
        <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                {isEdit ? 'Edit Item' : 'Add New Item'}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
                {isEdit ? 'Update item details and stock information' : 'Create a new inventory item'}
            </p>
        </div>
      </div>

      {submitError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded relative dark:bg-red-900/20 dark:border-red-800 dark:text-red-400" role="alert">
          <strong className="font-bold">Error: </strong>
          <span className="block sm:inline">{submitError}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Information */}
        <div className="space-y-4">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                📋 Basic Information
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="name">Item Name *</Label>
                    <Input
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleChange}
                        placeholder="Enter item name"
                        className={errors.name ? "border-red-500" : ""}
                    />
                    {errors.name && <p className="text-xs text-red-500">{errors.name}</p>}
                </div>
                <div className="space-y-2">
                    <Label htmlFor="code">Item Code</Label>
                    <Input
                        id="code"
                        name="code"
                        value={formData.code}
                        onChange={handleChange}
                        placeholder="Optional item code/SKU"
                    />
                </div>
            </div>

            <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                    id="description"
                    name="description"
                    value={formData.description}
                    // @ts-ignore - Textarea onChange might differ slightly in types but functionally same
                    onChange={handleChange}
                    placeholder="Item description (optional)"
                    rows={3}
                />
            </div>

             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label htmlFor="unit">Unit of Measure *</Label>
                    <select
                        id="unit"
                        value={formData.unit?.id || ''}
                        onChange={handleUnitChange}
                        className={`${selectClass} ${errors.unit ? "border-red-500" : ""}`}
                    >
                        <option value="">Select Unit</option>
                        {units.map(unit => (
                            <option key={unit.id} value={unit.id}>
                                {unit.name} {unit.short_name ? `(${unit.short_name})` : ''}
                            </option>
                        ))}
                    </select>
                    {errors.unit && <p className="text-xs text-red-500">{errors.unit}</p>}
                </div>

                <div className="space-y-2">
                    <Label>Categories</Label>
                    {categories.length === 0 ? (
                        <p className="text-sm text-gray-500 italic">No categories available</p>
                    ) : (
                        <div className="flex flex-wrap gap-3 pt-2">
                            {categories.map(category => (
                                <div key={category.id} className="flex items-center space-x-2">
                                     <Checkbox 
                                        id={`cat-${category.id}`} 
                                        checked={formData.categories.some(c => c.id === category.id)}
                                        onCheckedChange={() => handleCategoryToggle(category.id)}
                                     />
                                     <Label htmlFor={`cat-${category.id}`} className="cursor-pointer font-normal">
                                        {category.name}
                                     </Label>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>

        {/* Pricing */}
        <div className="space-y-4">
             <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                💰 Pricing
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div className="space-y-2">
                    <Label htmlFor="purchase_price" className="flex items-center gap-1">
                        Purchase Price
                         {formData.is_manufacturing && (
                             <span title="Calculated from recipe" className="text-gray-400 cursor-help">
                                 <Info className="h-3 w-3" />
                             </span>
                         )}
                    </Label>
                    <Input
                        id="purchase_price"
                        name="purchase_price"
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.purchase_price}
                        onChange={handleChange}
                        disabled={formData.is_manufacturing}
                        className={formData.is_manufacturing ? "bg-gray-100 dark:bg-gray-800" : ""}
                    />
                    {formData.is_manufacturing && (
                         <p className="text-xs text-blue-500">Derived from Recipe cost</p>
                    )}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="sale_price">Sale Price</Label>
                     <Input
                        id="sale_price"
                        name="sale_price"
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.sale_price}
                        onChange={handleChange}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                     <Label htmlFor="sale_discount_percentage">Discount %</Label>
                     <Input
                        id="sale_discount_percentage"
                        name="sale_discount_percentage"
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={formData.sale_discount_percentage}
                        onChange={handleChange}
                    />
                </div>
                <div className="space-y-2">
                     <Label htmlFor="sale_discount_amount">Discount Amount</Label>
                     <Input
                        id="sale_discount_amount"
                        name="sale_discount_amount"
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.sale_discount_amount}
                        onChange={handleChange}
                    />
                </div>
            </div>
        </div>

        {/* Stock Management */}
        <div className="space-y-4">
             <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                📊 Stock Management
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                     <Label htmlFor="opening_stock">Opening Stock</Label>
                     <Input
                        id="opening_stock"
                        name="opening_stock"
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.opening_stock}
                        onChange={handleChange}
                    />
                </div>
                <div className="space-y-2">
                     <Label htmlFor="min_stock_qty">Minimum Stock Alert Level</Label>
                     <Input
                        id="min_stock_qty"
                        name="min_stock_qty"
                        type="number"
                        step="0.01"
                        min="0"
                        value={formData.min_stock_qty}
                        onChange={handleChange}
                    />
                </div>
            </div>
        </div>

        {/* Options */}
        <div className="space-y-4">
             <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                ⚙️ Options
            </h2>
            <div className="space-y-4 bg-gray-50 dark:bg-gray-900/50 p-4 rounded-lg border border-gray-100 dark:border-gray-800">
                <div className="flex items-start space-x-3">
                    <Checkbox
                        id="is_manufacturing"
                        checked={formData.is_manufacturing}
                        onCheckedChange={(checked) => handleCheckboxChange(checked as boolean, 'is_manufacturing')}
                        className="mt-1"
                    />
                    <div>
                        <Label htmlFor="is_manufacturing" className="font-medium">Manufacturing Item</Label>
                        <p className="text-sm text-gray-500">This item is produced through manufacturing</p>
                    </div>
                </div>

                <div className="flex items-start space-x-3">
                    <Checkbox
                        id="is_batch_tracking"
                        checked={formData.is_batch_tracking}
                        onCheckedChange={(checked) => handleCheckboxChange(checked as boolean, 'is_batch_tracking')}
                        className="mt-1"
                    />
                     <div>
                        <Label htmlFor="is_batch_tracking" className="font-medium">Batch Tracking</Label>
                         <p className="text-sm text-gray-500">Track this item by batch numbers</p>
                    </div>
                </div>
            </div>
        </div>

        {/* Recipe Section */}
        {formData.is_manufacturing && (
             <div className="space-y-4">
                 <div className="flex justify-between items-center">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                        🥣 Manufacturing Recipe
                    </h2>
                     <Button type="button" variant="outline" size="sm" onClick={addRecipeIngredient}>
                        <Plus className="h-4 w-4 mr-2" /> Add Ingredient
                     </Button>
                 </div>

                 <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg flex justify-between items-center border border-blue-100 dark:border-blue-800">
                     <span className="font-medium text-blue-900 dark:text-blue-300">Total Manufacturing Cost:</span>
                     <span className="font-bold text-xl text-blue-700 dark:text-blue-400">
                        ₹{totalRecipeCost.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                     </span>
                 </div>

                  {formData.recipe.ingredients.length === 0 ? (
                        <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-lg dark:border-gray-800">
                            <p className="text-gray-500">No ingredients added. Click "Add Ingredient" to start defining the recipe.</p>
                        </div>
                  ) : (
                      <div className="border rounded-md overflow-hidden">
                          <Table>
                              <TableHeader>
                                  <TableRow>
                                      <TableHead className="w-[40%]">Ingredient Item</TableHead>
                                      <TableHead className="w-[20%]">Quantity Needed</TableHead>
                                      <TableHead className="text-right w-[20%]">Purchase Cost</TableHead>
                                      <TableHead className="text-right w-[10%]">Total Cost</TableHead>
                                      <TableHead className="w-[10%]"></TableHead>
                                  </TableRow>
                              </TableHeader>
                              <TableBody>
                                  {formData.recipe.ingredients.map((ing, index) => {
                                      const rawMaterialId = typeof ing.raw_material === 'object' ? (ing.raw_material as any).id : Number(ing.raw_material);
                                      const selectedItem = allItems.find(item => item.id === rawMaterialId);
                                      const unitPrice = parseFloat(String(selectedItem?.purchase_price || 0));
                                      const quantity = parseFloat(ing.quantity_needed || '0');
                                      const subtotal = unitPrice * quantity;
                                      const itemUnit = selectedItem?.unit?.name ? `(${selectedItem.unit.name})` : '';

                                      return (
                                          <TableRow key={index}>
                                              <TableCell>
                                                  <select
                                                      value={rawMaterialId || ''}
                                                      onChange={(e) => handleRecipeIngredientChange(index, 'raw_material', Number(e.target.value))}
                                                      className={`${selectClass} h-9 py-1`}
                                                  >
                                                      <option value="">Select Item</option>
                                                       {allItems
                                                          .filter(item => item.id !== Number(id))
                                                          .map(item => (
                                                              <option key={item.id} value={item.id}>
                                                                  {item.name} {item.code ? `(${item.code})` : ''}
                                                              </option>
                                                          ))}
                                                  </select>
                                              </TableCell>
                                              <TableCell>
                                                  <div className="relative">
                                                      <Input
                                                          type="number"
                                                          step="0.001"
                                                          min="0"
                                                          value={ing.quantity_needed}
                                                          onChange={(e) => handleRecipeIngredientChange(index, 'quantity_needed', e.target.value)}
                                                          className="h-9"
                                                      />
                                                      {itemUnit && (
                                                          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500 pointer-events-none">
                                                              {itemUnit}
                                                          </span>
                                                      )}
                                                  </div>
                                              </TableCell>
                                              <TableCell className="text-right">
                                                  ₹{unitPrice.toFixed(2)}
                                              </TableCell>
                                              <TableCell className="text-right font-medium">
                                                  ₹{subtotal.toFixed(2)}
                                              </TableCell>
                                              <TableCell className="text-center">
                                                  <Button
                                                      type="button"
                                                      variant="ghost"
                                                      size="icon"
                                                      className="text-red-500 hover:text-red-700 hover:bg-red-50 h-8 w-8"
                                                      onClick={() => removeRecipeIngredient(index)}
                                                  >
                                                      <Trash2 className="h-4 w-4" />
                                                  </Button>
                                              </TableCell>
                                          </TableRow>
                                      );
                                  })}
                              </TableBody>
                          </Table>
                      </div>
                  )}

                  <div className="space-y-2">
                        <Label htmlFor="recipe_description">Recipe Notes</Label>
                        <Textarea
                            id="recipe_description"
                            value={formData.recipe.description || ''}
                            onChange={(e) => setFormData(prev => ({
                                ...prev,
                                recipe: { ...prev.recipe, description: e.target.value }
                            }))}
                            placeholder="Additional notes for production..."
                            rows={2}
                        />
                   </div>
             </div>
        )}

        <div className="flex justify-end gap-4 pt-6 border-t border-gray-100 dark:border-gray-800">
             <Button
                type="button"
                variant="outline"
                onClick={() => navigate('/items')}
                disabled={loading}
             >
                 Cancel
             </Button>
             <Button
                type="submit"
                disabled={loading}
             >
                 {loading ? (
                     <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Saving...
                     </>
                 ) : (
                     <>
                        <Save className="mr-2 h-4 w-4" />
                        {isEdit ? 'Update Item' : 'Create Item'}
                     </>
                 )}
             </Button>
        </div>
      </form>
    </div>
  );
}
