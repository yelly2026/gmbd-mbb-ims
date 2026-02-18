import React from 'react';
import { Button } from '@/components/ui/button';
import { Archive, Download, Trash2, X } from 'lucide-react';

export default function BulkActionBar({
  selectedItems = [],
  onClearSelection,
  onBulkArchive,
  onBulkDispose,
  onBulkMoveLocation,
  onExportCSV,
}) {
  const count = selectedItems.length;

  const handleArchive = async () => {
    if (!count || !onBulkArchive) return;
    await onBulkArchive(selectedItems);
    onClearSelection?.();
  };

  const handleDispose = async () => {
    if (!count || !onBulkDispose) return;
    const reason = window.prompt('Dispose reason:', 'Expired');
    if (!reason) return;
    const notes = window.prompt('Notes (optional):', '') || '';
    await onBulkDispose(selectedItems, reason, notes);
    onClearSelection?.();
  };

  const handleMove = async () => {
    if (!count || !onBulkMoveLocation) return;
    const room = window.prompt('New room/area (leave blank to keep current):', '') || '';
    const storageType = window.prompt('New storage type (leave blank to keep current):', '') || '';
    const storageNumber = window.prompt('New storage number (leave blank to keep current):', '') || '';
    const position = window.prompt('New position (leave blank to keep current):', '') || '';

    if (!room && !storageType && !storageNumber && !position) return;

    await onBulkMoveLocation(selectedItems, {
      room_area: room || undefined,
      storage_type: storageType || undefined,
      storage_number: storageNumber || undefined,
      position: position || undefined,
    });
    onClearSelection?.();
  };

  const handleExport = () => {
    if (!count || !onExportCSV) return;
    onExportCSV(selectedItems);
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-sm font-medium text-slate-700">{count} item{count !== 1 ? 's' : ''} selected</div>
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={handleArchive}>
          <Archive className="mr-2 h-4 w-4" />
          Archive
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={handleDispose}>
          <Trash2 className="mr-2 h-4 w-4" />
          Dispose
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={handleMove}>
          Move
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={handleExport}>
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onClearSelection}>
          <X className="mr-2 h-4 w-4" />
          Clear
        </Button>
      </div>
    </div>
  );
}
