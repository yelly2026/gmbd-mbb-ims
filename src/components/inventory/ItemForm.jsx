import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import DatePickerInput from '@/components/ui/date-picker-input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';

const generateQRCode = () => {
  return `LAB-${Date.now()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
};

const ROOM_AREA_OPTIONS = [
  'MBB Lab',
  'RT-PCR Room',
  'PCR Room',
  'Isozyme Ref'
];

const STORAGE_TYPE_OPTIONS = [
  'Shelf',
  'Cabinet',
  'Bench',
  'Table',
  'Freezer',
  'Fridge'
];

const POSITION_OPTIONS = [
  'Top',
  'Middle',
  'Bottom'
];

export default function ItemForm({ open, onOpenChange, item, category, onSave }) {
  const [formData, setFormData] = useState({
    name: '',
    category: category,
    quantity: 0,
    unit: '',
    room_area: '',
    storage_type: '',
    storage_number: '',
    position: '',
    project_fund_source: '',
    expiration_date: '',
    minimum_stock: 0,
    qr_code_value: '',
    description: '',
    supplier: '',
    status: 'active',
    date_received: '',
    lot_number: '',
    opened_date: '',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (item) {
      setFormData({
        name: item.name || '',
        category: item.category || category,
        quantity: item.quantity || 0,
        unit: item.unit || '',
        room_area: item.room_area || '',
        storage_type: item.storage_type || '',
        storage_number: item.storage_number || '',
        position: item.position || '',
        project_fund_source: item.project_fund_source || '',
        expiration_date: item.expiration_date || '',
        minimum_stock: item.minimum_stock || 0,
        qr_code_value: item.qr_code_value || '',
        description: item.description || '',
        supplier: item.supplier || '',
        status: item.status || 'active',
        date_received: item.date_received || '',
        lot_number: item.lot_number || '',
        opened_date: item.opened_date || '',
      });
    } else {
      setFormData({
        name: '',
        category: category,
        quantity: 0,
        unit: '',
        room_area: '',
        storage_type: '',
        storage_number: '',
        position: '',
        project_fund_source: '',
        expiration_date: '',
        minimum_stock: 0,
        qr_code_value: generateQRCode(),
        description: '',
        supplier: '',
        status: 'active',
        date_received: '',
        lot_number: '',
        opened_date: '',
      });
    }
    setErrors({});
  }, [item, category, open]);

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Name is required';
    if (!formData.unit.trim()) newErrors.unit = 'Unit is required';
    if (!formData.room_area) newErrors.room_area = 'Room/Area is required';
    if (!formData.storage_type) newErrors.storage_type = 'Storage type is required';
    if (formData.quantity < 0) newErrors.quantity = 'Quantity cannot be negative';
    if (formData.minimum_stock < 0) newErrors.minimum_stock = 'Minimum stock cannot be negative';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsLoading(true);
    try {
      await onSave(formData);
      onOpenChange(false);
    } catch (error) {
      console.error('Error saving item:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: null }));
    }
  };

  const units = category === 'chemical' 
    ? ['mL', 'L', 'g', 'kg', 'mg', 'µL', 'µg', 'mol', 'mmol']
    : ['pcs', 'box', 'pack', 'set', 'pair', 'roll', 'sheet'];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px] max-h-[90vh] overflow-y-auto p-0 rounded-2xl border-slate-200 shadow-2xl [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white">
          <DialogTitle className="text-xl font-semibold tracking-tight">
            {item ? 'Edit' : 'Add'} {category === 'chemical' ? 'Chemical' : 'Consumable'}
          </DialogTitle>
          <DialogDescription className="text-slate-500">
            {item ? 'Update the item details below.' : 'Fill in the details for the new item.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Enter item name"
                className={errors.name ? 'border-red-500' : ''}
              />
              {errors.name && <p className="text-red-500 text-sm mt-1">{errors.name}</p>}
            </div>

            <div>
              <Label htmlFor="quantity">Quantity *</Label>
              <Input
                id="quantity"
                type="number"
                min="0"
                step="0.01"
                value={formData.quantity}
                onChange={(e) => handleChange('quantity', parseFloat(e.target.value) || 0)}
                className={errors.quantity ? 'border-red-500' : ''}
              />
              {errors.quantity && <p className="text-red-500 text-sm mt-1">{errors.quantity}</p>}
            </div>

            <div>
              <Label htmlFor="unit">Unit *</Label>
              <Select
                value={formData.unit}
                onValueChange={(value) => handleChange('unit', value)}
              >
                <SelectTrigger className={errors.unit ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select unit" />
                </SelectTrigger>
                <SelectContent>
                  {units.map(unit => (
                    <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.unit && <p className="text-red-500 text-sm mt-1">{errors.unit}</p>}
            </div>

            <div>
              <Label htmlFor="minimum_stock">Minimum Stock</Label>
              <Input
                id="minimum_stock"
                type="number"
                min="0"
                step="0.01"
                value={formData.minimum_stock}
                onChange={(e) => handleChange('minimum_stock', parseFloat(e.target.value) || 0)}
              />
            </div>

            <div>
              <Label htmlFor="project_fund_source">Project / Fund Source</Label>
              <Input
                id="project_fund_source"
                value={formData.project_fund_source}
                onChange={(e) => handleChange('project_fund_source', e.target.value)}
                placeholder="e.g., MBB Research Grant 2024"
              />
            </div>

            {/* Storage Location Section */}
            <div className="col-span-2 pt-1">
              <p className="text-sm font-semibold text-slate-700 mb-3 border-b border-slate-200 pb-2">Storage Location</p>
            </div>

            <div>
              <Label htmlFor="room_area">Room / Area *</Label>
              <Select
                value={formData.room_area}
                onValueChange={(value) => handleChange('room_area', value)}
              >
                <SelectTrigger className={errors.room_area ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select room" />
                </SelectTrigger>
                <SelectContent>
                  {ROOM_AREA_OPTIONS.map(opt => (
                    <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.room_area && <p className="text-red-500 text-sm mt-1">{errors.room_area}</p>}
            </div>

            <div>
              <Label htmlFor="storage_type">Storage Type *</Label>
              <Select
                value={formData.storage_type}
                onValueChange={(value) => handleChange('storage_type', value)}
              >
                <SelectTrigger className={errors.storage_type ? 'border-red-500' : ''}>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {STORAGE_TYPE_OPTIONS.map(opt => (
                    <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.storage_type && <p className="text-red-500 text-sm mt-1">{errors.storage_type}</p>}
            </div>

            <div>
              <Label htmlFor="storage_number">Storage Number</Label>
              <Input
                id="storage_number"
                value={formData.storage_number}
                onChange={(e) => handleChange('storage_number', e.target.value)}
                placeholder="e.g., 1, 2, A"
              />
            </div>

            <div>
              <Label htmlFor="position">Position</Label>
              <Select
                value={formData.position}
                onValueChange={(value) => handleChange('position', value)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select position" />
                </SelectTrigger>
                <SelectContent>
                  {POSITION_OPTIONS.map(opt => (
                    <SelectItem key={opt} value={opt}>{opt}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Chemical-specific fields */}
            {category === 'chemical' && (
              <>
                <div className="col-span-2 pt-1">
                  <p className="text-sm font-semibold text-slate-700 mb-3 border-b border-slate-200 pb-2">Chemical Details</p>
                </div>

                <div>
                  <Label htmlFor="expiration_date">Expiration Date</Label>
                  <DatePickerInput
                    id="expiration_date"
                    value={formData.expiration_date}
                    onChange={(value) => handleChange('expiration_date', value)}
                    placeholder="Select expiration date"
                  />
                </div>

                <div>
                  <Label htmlFor="lot_number">Lot/Batch Number</Label>
                  <Input
                    id="lot_number"
                    value={formData.lot_number}
                    onChange={(e) => handleChange('lot_number', e.target.value)}
                    placeholder="e.g., LOT-2024-001"
                  />
                </div>

                <div>
                  <Label htmlFor="date_received">Date Received</Label>
                  <DatePickerInput
                    id="date_received"
                    value={formData.date_received}
                    onChange={(value) => handleChange('date_received', value)}
                    placeholder="Select date received"
                  />
                </div>

                <div>
                  <Label htmlFor="opened_date">Date Opened</Label>
                  <DatePickerInput
                    id="opened_date"
                    value={formData.opened_date}
                    onChange={(value) => handleChange('opened_date', value)}
                    placeholder="Select opened date"
                  />
                </div>
              </>
            )}

            <div className="col-span-2">
              <Label htmlFor="supplier">Supplier</Label>
              <Input
                id="supplier"
                value={formData.supplier}
                onChange={(e) => handleChange('supplier', e.target.value)}
                placeholder="Supplier name"
              />
            </div>

            <div className="col-span-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => handleChange('description', e.target.value)}
                placeholder="Additional notes..."
                rows={3}
              />
            </div>

          </div>
          <DialogFooter className="sticky bottom-0 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80 border-t border-slate-100 px-0 pt-4 pb-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                item ? 'Update' : 'Add Item'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
