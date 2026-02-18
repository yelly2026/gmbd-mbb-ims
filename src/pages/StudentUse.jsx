import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Search, 
  FlaskConical, 
  Package, 
  MapPin,
  AlertTriangle,
  CheckCircle,
  Loader2,
  Lock,
  User,
  Hash,
  FileText,
  X,
  AlertCircle,
  Minus,
  Plus,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { toast, Toaster } from 'sonner';
import { isBefore, addDays } from 'date-fns';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { formatLocation } from '../components/inventory/ItemsTable';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import debounce from 'lodash/debounce';
import { invokeEdgeFunction } from '@/lib/edgeClient';

const SESSION_KEY = 'lab_student_session';
const SESSION_DURATION = 4 * 60 * 60 * 1000; // 4 hours
const RECENT_ITEMS_KEY = 'lab_recent_items';
const MAX_RECENT_ITEMS = 5;

export default function StudentUse() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  // Item search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [recentItems, setRecentItems] = useState([]);
  const [allItems, setAllItems] = useState([]);

  // Usage form state
  const [studentName, setStudentName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [experiment, setExperiment] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const searchInputRef = useRef(null);

  useEffect(() => {
    checkSession();
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      const stored = localStorage.getItem(RECENT_ITEMS_KEY);
      if (stored) {
        try {
          setRecentItems(JSON.parse(stored));
        } catch (e) {
          console.error('Error parsing recent items:', e);
        }
      }
      loadAllItems();
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    }
  }, [isAuthenticated]);

  const loadAllItems = async () => {
    try {
      const res = await invokeEdgeFunction('student-items', {}, { requireAuth: false });
      const items = res?.items || [];
      setAllItems(items);
    } catch (error) {
      console.error('Error loading items:', error);
    }
  };

  const saveRecentItem = (item) => {
    const updated = [item, ...recentItems.filter((r) => r.id !== item.id)].slice(0, MAX_RECENT_ITEMS);
    setRecentItems(updated);
    localStorage.setItem(RECENT_ITEMS_KEY, JSON.stringify(updated));
  };

  const checkSession = async () => {
    try {
      const session = localStorage.getItem(SESSION_KEY);
      if (session) {
        const { expiry, verified } = JSON.parse(session);
        if (verified && new Date().getTime() < expiry) {
          setIsAuthenticated(true);
        } else {
          localStorage.removeItem(SESSION_KEY);
        }
      }
    } catch (error) {
      console.error('Error checking session:', error);
    } finally {
      setIsCheckingSession(false);
    }
  };

  const verifyPin = async () => {
    setPinError('');
    setIsVerifying(true);

    try {
      const result = await invokeEdgeFunction('verify-pin', { pin: pinInput }, { requireAuth: false });
      if (result?.valid) {
        const session = {
          verified: true,
          expiry: new Date().getTime() + SESSION_DURATION,
        };
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
        setIsAuthenticated(true);
        toast.success('Access granted');
      } else {
        setPinError('Incorrect PIN. Please try again.');
      }
    } catch (error) {
      setPinError(error.message || 'Failed to verify PIN. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  const searchItems = useCallback(
    debounce((query) => {
      if (!query.trim()) {
        setSearchResults([]);
        setIsSearching(false);
        return;
      }

      setIsSearching(true);
      const q = query.toLowerCase();
      const filtered = allItems.filter((item) => item.name.toLowerCase().includes(q) || item.location?.toLowerCase().includes(q));
      setSearchResults(filtered.slice(0, 15));
      setIsSearching(false);
    }, 300),
    [allItems]
  );

  useEffect(() => {
    if (searchQuery) {
      setIsSearching(true);
    }
    searchItems(searchQuery);
  }, [searchQuery, searchItems]);

  const selectItem = (item) => {
    invokeEdgeFunction('student-items', { item_id: item.id }, { requireAuth: false })
      .then((res) => {
        const latest = Array.isArray(res?.items) && res.items.length > 0 ? res.items[0] : item;
        setSelectedItem(latest);
        saveRecentItem(latest);
      })
      .catch(() => {
        setSelectedItem(item);
        saveRecentItem(item);
      });

    setSearchQuery('');
    setSearchResults([]);
    setQuantity(1);
    setFormError('');
  };

  const closeSheet = () => {
    setSelectedItem(null);
    setQuantity(1);
    setNotes('');
    setFormError('');
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 100);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (!studentName.trim()) {
      setFormError('Your name is required');
      return;
    }

    if (quantity <= 0) {
      setFormError('Quantity must be greater than 0');
      return;
    }

    if (quantity > selectedItem.quantity) {
      setFormError(`Insufficient stock. Available: ${selectedItem.quantity} ${selectedItem.unit}`);
      return;
    }

    setIsSubmitting(true);
    try {
      await invokeEdgeFunction(
        'student-use-item',
        {
          pin: pinInput,
          item_id: selectedItem.id,
          quantity,
          student_name: studentName.trim(),
          student_id: studentId.trim() || null,
          experiment: experiment.trim() || null,
          notes: notes.trim() || null,
        },
        { requireAuth: false, headers: { 'x-idempotency-key': `${Date.now()}-${Math.random().toString(36).slice(2, 10)}` } }
      );

      toast.success(`Recorded: ${quantity} ${selectedItem.unit} of ${selectedItem.name}`);

      const updatedItem = { ...selectedItem, quantity: selectedItem.quantity - quantity };
      saveRecentItem(updatedItem);

      closeSheet();
    } catch (error) {
      setFormError(error.message || 'Failed to record usage');
      toast.error(error.message || 'Failed to record usage');
    } finally {
      setIsSubmitting(false);
    }
  };
const getItemStatus = (item) => {
    const statuses = [];
    
    if (item.status === 'disposed') {
      return [{ label: 'DISPOSED', color: 'bg-red-100 text-red-700 border-red-200' }];
    }
    
    if (item.quantity <= item.minimum_stock) {
      statuses.push({ label: 'Low Stock', color: 'bg-amber-100 text-amber-700 border-amber-200' });
    }
    
    if (item.expiration_date) {
      const expDate = new Date(item.expiration_date);
      if (isBefore(expDate, new Date())) {
        statuses.push({ label: 'Expired', color: 'bg-red-100 text-red-700 border-red-200' });
      } else if (isBefore(expDate, addDays(new Date(), 30))) {
        statuses.push({ label: 'Expiring Soon', color: 'bg-amber-100 text-amber-700 border-amber-200' });
      }
    }
    
    return statuses;
  };

  const getQuickButtons = (unit) => {
    const u = unit?.toLowerCase() || '';
    if (u === 'pcs' || u === 'pieces' || u === 'pc' || u === 'units' || u === 'unit') {
      return [1, 5, 10];
    }
    return [10, 50, 100];
  };

  const adjustQuantity = (delta) => {
    const newVal = Math.max(0, quantity + delta);
    if (selectedItem && newVal <= selectedItem.quantity) {
      setQuantity(newVal);
    } else if (selectedItem) {
      setQuantity(selectedItem.quantity);
    }
  };

  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <Toaster position="top-center" richColors />
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          <p className="text-slate-500 text-sm">Loading...</p>
        </div>
      </div>
    );
  }

  // PIN Entry Screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 sm:p-6">
        <Toaster position="top-center" richColors />

        <div className="w-full max-w-5xl rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-2xl shadow-slate-300/60 grid grid-cols-1 lg:grid-cols-2 lg:min-h-[560px]">
          <div className="hidden lg:block relative bg-gradient-to-br from-slate-900 via-slate-800 to-blue-900 p-8 sm:p-10 lg:p-12 text-white">
            <div className="absolute inset-0 pointer-events-none">
              <div className="absolute -top-20 -right-20 w-64 h-64 bg-blue-400/20 rounded-full blur-3xl" />
              <div className="absolute -bottom-24 -left-16 w-72 h-72 bg-cyan-300/20 rounded-full blur-3xl" />
            </div>

            <div className="relative z-10 h-full flex flex-col">
              <div className="w-20 h-20 rounded-2xl bg-white/10 backdrop-blur flex items-center justify-center ring-1 ring-white/20 mx-auto">
                <img src="/logo.png" alt="System Logo" className="w-14 h-14 object-contain" />
              </div>

              <div className="mt-8">
                <h1 className="text-3xl font-bold tracking-tight">Student Use Portal</h1>
                <p className="mt-3 text-slate-200 max-w-md">
                  Record real-time laboratory item usage with guided access and controlled stock updates.
                </p>
              </div>

              <div className="mt-8 space-y-3">
                <div className="flex items-center gap-3 text-slate-100">
                  <FlaskConical className="w-4 h-4 text-cyan-300" />
                  <span className="text-sm">Use chemicals with live stock validation</span>
                </div>
                <div className="flex items-center gap-3 text-slate-100">
                  <Package className="w-4 h-4 text-cyan-300" />
                  <span className="text-sm">Track consumables per student activity</span>
                </div>
                <div className="flex items-center gap-3 text-slate-100">
                  <Clock className="w-4 h-4 text-cyan-300" />
                  <span className="text-sm">Auto-logged usage history with timestamps</span>
                </div>
              </div>

              <div className="mt-auto pt-10 flex items-center gap-2 text-xs text-slate-300">
                <ShieldCheck className="w-4 h-4 text-emerald-300" />
                <span>PIN-protected student access</span>
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-8 lg:p-10 bg-white flex items-center">
            <Card className="w-full border-0 shadow-none">
              <CardHeader className="space-y-2 px-0 pt-0 text-left pb-3">
                <div className="lg:hidden w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-md shadow-blue-600/30 mb-3">
                  <img src="/logo.png" alt="System Logo" className="w-9 h-9 object-contain" />
                </div>
                <CardTitle className="text-2xl tracking-tight">Enter Lab Access</CardTitle>
                <CardDescription>Use your lab PIN to continue</CardDescription>
              </CardHeader>
              <CardContent className="px-0 pb-0">
                <div className="space-y-5">
                  {pinError && (
                    <Alert variant="destructive" className="py-3 border-red-200 bg-red-50">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription className="text-sm">{pinError}</AlertDescription>
                    </Alert>
                  )}

                  <div>
                    <Label className="text-sm font-medium text-slate-700 mb-2 block">Lab PIN</Label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                      <Input
                        type="password"
                        inputMode="numeric"
                        maxLength={10}
                        value={pinInput}
                        onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                        onKeyDown={(e) => e.key === 'Enter' && verifyPin()}
                        placeholder="Enter PIN"
                        className="pl-12 text-center text-xl sm:text-2xl tracking-[0.35em] sm:tracking-[0.5em] font-mono h-12 sm:h-14 rounded-[1.5rem] border-slate-200 bg-slate-50 focus:bg-white transition-colors"
                        autoFocus
                      />
                    </div>
                  </div>

                  <Button
                    onClick={verifyPin}
                    disabled={isVerifying || !pinInput}
                    className="w-full h-11 rounded-[1.5rem] text-sm font-semibold text-white bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-600 hover:from-sky-400 hover:via-blue-500 hover:to-indigo-500 shadow-lg shadow-blue-700/30 transition-all duration-300"
                  >
                    {isVerifying ? (
                      <>
                        <Loader2 className="mr-2 w-4 h-4 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      'Enter Lab'
                    )}
                  </Button>

                  <p className="text-xs text-slate-400">
                    Contact your lab administrator if you need access.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  // Main Student Interface - Mobile First
  return (
    <div className="min-h-screen bg-slate-50">
      <Toaster position="top-center" richColors />
      
      {/* Compact Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-sm px-4 py-3">
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center shadow-md">
              <img src="/logo.png" alt="System Logo" className="w-7 h-7 object-contain" />
            </div>
            <span className="font-bold text-slate-900">GMBD MBB Lab</span>
          </div>
          <Badge className="bg-emerald-500 text-white border-0 text-xs px-2.5 py-1 shadow-sm">
            <CheckCircle className="w-3 h-3 mr-1" />
            Student Mode
          </Badge>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-4 sm:py-6">
        {/* Page Title */}
        <h1 className="text-xl font-bold text-slate-900 mb-4">Record Item Usage</h1>

        {/* Search Input - Full Width */}
        <div className="relative mb-5">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            ref={searchInputRef}
            placeholder="Search items by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 h-12 text-base border-slate-200 bg-white shadow-sm focus:shadow-md transition-shadow rounded-xl"
          />
          {isSearching && (
            <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 animate-spin text-blue-500" />
          )}
        </div>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 mb-5 max-h-[50vh] overflow-y-auto shadow-md">
            {searchResults.map((item) => (
              <ItemRow key={item.id} item={item} onSelect={selectItem} getItemStatus={getItemStatus} />
            ))}
          </div>
        )}

        {searchQuery && searchResults.length === 0 && !isSearching && (
          <div className="text-center py-10 bg-white rounded-xl border border-slate-200">
            <Search className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-slate-500 text-sm">No items found for "{searchQuery}"</p>
          </div>
        )}

        {/* Recent Items - Show when not searching */}
        {!searchQuery && recentItems.length > 0 && (
          <div className="mb-5">
            <div className="flex items-center gap-2 mb-3">
              <Clock className="w-4 h-4 text-blue-500" />
              <span className="text-sm font-semibold text-slate-700">Recently Used</span>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 shadow-md">
              {recentItems.map((item) => (
                <ItemRow key={item.id} item={item} onSelect={selectItem} getItemStatus={getItemStatus} />
              ))}
            </div>
          </div>
        )}

        {/* Empty State */}
        {!searchQuery && recentItems.length === 0 && (
          <div className="text-center py-16 bg-white rounded-xl border border-slate-200 shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-slate-400" />
            </div>
            <h3 className="font-semibold text-slate-700 mb-1">Search for an item</h3>
            <p className="text-slate-500 text-sm">Find items to record your usage</p>
          </div>
        )}
      </main>

      {/* Bottom Sheet for Item Usage */}
      <Drawer open={!!selectedItem} onOpenChange={(open) => !open && closeSheet()}>
        <DrawerContent className="max-h-[90vh]">
          <div className="mx-auto w-full max-w-lg">
            <DrawerHeader className="pb-2">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${selectedItem?.category === 'chemical' ? 'bg-indigo-100' : 'bg-emerald-100'}`}>
                    {selectedItem?.category === 'chemical' ? (
                      <FlaskConical className="w-6 h-6 text-indigo-600" />
                    ) : (
                      <Package className="w-6 h-6 text-emerald-600" />
                    )}
                  </div>
                  <div>
                    <DrawerTitle className="text-left text-base">{selectedItem?.name}</DrawerTitle>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-sm text-slate-600">
                        {selectedItem?.quantity} {selectedItem?.unit} available
                      </span>
                      {(selectedItem?.room_area || selectedItem?.location) && (
                        <span className="text-xs text-slate-400 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {formatLocation(selectedItem)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <DrawerClose asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <X className="w-4 h-4" />
                  </Button>
                </DrawerClose>
              </div>
              
              {/* Status badges */}
              {selectedItem && getItemStatus(selectedItem).length > 0 && (
                <div className="flex gap-1 mt-2">
                  {getItemStatus(selectedItem).map((status, idx) => (
                    <Badge key={idx} variant="outline" className={`text-xs ${status.color}`}>
                      {status.label}
                    </Badge>
                  ))}
                </div>
              )}
            </DrawerHeader>

            <div className="px-4 pb-4 overflow-y-auto max-h-[60vh]">
              {selectedItem?.status === 'disposed' ? (
                <Alert variant="destructive" className="mb-4">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    This item is disposed and cannot be used.
                  </AlertDescription>
                </Alert>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {formError && (
                    <Alert variant="destructive" className="py-2">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription className="text-sm">{formError}</AlertDescription>
                    </Alert>
                  )}

                  {/* Quantity with +/- and quick buttons */}
                  <div>
                    <Label className="text-sm">Quantity *</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-10 w-10 flex-shrink-0"
                        onClick={() => adjustQuantity(-1)}
                        disabled={quantity <= 0}
                      >
                        <Minus className="w-4 h-4" />
                      </Button>
                      <Input
                        type="number"
                        min="0.01"
                        step="0.01"
                        max={selectedItem?.quantity}
                        value={quantity}
                        onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
                        className="text-center text-lg font-semibold h-10"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-10 w-10 flex-shrink-0"
                        onClick={() => adjustQuantity(1)}
                        disabled={selectedItem && quantity >= selectedItem.quantity}
                      >
                        <Plus className="w-4 h-4" />
                      </Button>
                      <span className="text-slate-500 font-medium text-sm w-12">{selectedItem?.unit}</span>
                    </div>
                    
                    {/* Quick add buttons */}
                    <div className="flex gap-2 mt-2">
                      {selectedItem && getQuickButtons(selectedItem.unit).map((val) => (
                        <Button
                          key={val}
                          type="button"
                          variant="outline"
                          size="sm"
                          className="flex-1 text-xs h-8"
                          onClick={() => adjustQuantity(val)}
                          disabled={selectedItem && quantity + val > selectedItem.quantity}
                        >
                          +{val}
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Student Name */}
                  <div>
                    <Label htmlFor="student_name" className="text-sm">Your Name *</Label>
                    <div className="relative mt-1">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        id="student_name"
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="Enter your name"
                        className="pl-9 h-10"
                      />
                    </div>
                  </div>

                  {/* Optional fields in a row */}
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label htmlFor="student_id" className="text-xs text-slate-500">Student ID</Label>
                      <div className="relative mt-1">
                        <Hash className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                        <Input
                          id="student_id"
                          value={studentId}
                          onChange={(e) => setStudentId(e.target.value)}
                          placeholder="Optional"
                          className="pl-8 h-9 text-sm"
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="experiment" className="text-xs text-slate-500">Experiment</Label>
                      <div className="relative mt-1">
                        <FileText className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
                        <Input
                          id="experiment"
                          value={experiment}
                          onChange={(e) => setExperiment(e.target.value)}
                          placeholder="Optional"
                          className="pl-8 h-9 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Notes */}
                  <div>
                    <Label htmlFor="notes" className="text-xs text-slate-500">Notes</Label>
                    <Textarea
                      id="notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Optional notes..."
                      rows={2}
                      className="mt-1 text-sm"
                    />
                  </div>
                </form>
              )}
            </div>

            {/* Sticky Submit Button */}
            {selectedItem?.status !== 'disposed' && (
              <div className="sticky bottom-0 p-4 bg-white border-t">
                <Button 
                  onClick={handleSubmit}
                  className="w-full h-12 text-base font-semibold" 
                  disabled={isSubmitting || quantity <= 0 || (selectedItem && quantity > selectedItem.quantity)}
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Recording...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5 mr-2" />
                      Record Usage
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}

// Extracted Item Row Component
function ItemRow({ item, onSelect, getItemStatus }) {
  const statuses = getItemStatus(item);
  const isDisposed = item.status === 'disposed';
  
  return (
    <button
      onClick={() => onSelect(item)}
      className={`w-full p-3.5 text-left transition-all duration-200 flex items-center gap-3 hover:bg-slate-50 active:bg-slate-100 ${isDisposed ? 'opacity-50' : ''}`}
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform duration-200 ${item.category === 'chemical' ? 'bg-indigo-100' : 'bg-emerald-100'}`}>
        {item.category === 'chemical' ? (
          <FlaskConical className="w-5 h-5 text-indigo-600" />
        ) : (
          <Package className="w-5 h-5 text-emerald-600" />
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-slate-900 text-sm truncate">{item.name}</p>
        <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
          <span className="font-medium">{item.quantity} {item.unit}</span>
          {(item.room_area || item.location) && (
            <>
              <span className="text-slate-300">|</span>
              <span className="truncate">{formatLocation(item)}</span>
            </>
          )}
        </div>
      </div>
      {statuses.length > 0 && (
        <div className="flex-shrink-0">
          {statuses.slice(0, 1).map((status, idx) => (
            <Badge key={idx} variant="outline" className={`text-xs px-2 py-0.5 font-medium ${status.color}`}>
              {status.label}
            </Badge>
          ))}
        </div>
      )}
    </button>
  );
}







