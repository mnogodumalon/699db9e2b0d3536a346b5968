import type { ZutatenMitNaehrwerten, LebensmittelStammdaten } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { IconPencil } from '@tabler/icons-react';

interface ZutatenMitNaehrwertenViewDialogProps {
  open: boolean;
  onClose: () => void;
  record: ZutatenMitNaehrwerten | null;
  onEdit: (record: ZutatenMitNaehrwerten) => void;
  lebensmittel_stammdatenList: LebensmittelStammdaten[];
}

export function ZutatenMitNaehrwertenViewDialog({ open, onClose, record, onEdit, lebensmittel_stammdatenList }: ZutatenMitNaehrwertenViewDialogProps) {
  function getLebensmittelStammdatenDisplayName(url?: unknown) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return lebensmittel_stammdatenList.find(r => r.record_id === id)?.fields.lebensmittel_name ?? '—';
  }

  if (!record) return null;

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Zutaten mit Nährwerten anzeigen</DialogTitle>
        </DialogHeader>
        <div className="flex justify-end">
          <Button size="sm" onClick={() => { onClose(); onEdit(record); }}>
            <IconPencil className="h-3.5 w-3.5 mr-1.5" />
            Bearbeiten
          </Button>
        </div>

        <div className="space-y-4">
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Lebensmittel</Label>
            <p className="text-sm">{getLebensmittelStammdatenDisplayName(record.fields.lebensmittel_referenz)}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Portionsgröße (in Gramm)</Label>
            <p className="text-sm">{record.fields.portionsgroesse ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kalorien (kcal)</Label>
            <p className="text-sm">{record.fields.kalorien ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Protein (g)</Label>
            <p className="text-sm">{record.fields.protein ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Kohlenhydrate (g)</Label>
            <p className="text-sm">{record.fields.kohlenhydrate ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Fett (g)</Label>
            <p className="text-sm">{record.fields.fett ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Ballaststoffe (g)</Label>
            <p className="text-sm">{record.fields.ballaststoffe ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Vitamin C (mg)</Label>
            <p className="text-sm">{record.fields.vitamin_c ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Calcium (mg)</Label>
            <p className="text-sm">{record.fields.calcium ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Eisen (mg)</Label>
            <p className="text-sm">{record.fields.eisen ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Natrium (mg)</Label>
            <p className="text-sm">{record.fields.natrium ?? '—'}</p>
          </div>
          <div className="space-y-1">
            <Label className="text-xs text-muted-foreground">Notizen (optional)</Label>
            <p className="text-sm whitespace-pre-wrap">{record.fields.notizen ?? '—'}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}