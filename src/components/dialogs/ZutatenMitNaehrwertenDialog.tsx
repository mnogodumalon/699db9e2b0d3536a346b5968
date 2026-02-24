import { useState, useEffect, useRef, useCallback } from 'react';
import type { ZutatenMitNaehrwerten, LebensmittelStammdaten } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import {
  Dialog, DialogContent, DialogHeader,
  DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Camera, Loader2, Upload, FileText, ImagePlus, Sparkles, X, CheckCircle2 } from 'lucide-react';
import { extractFromPhoto, fileToDataUri } from '@/lib/ai';

interface ZutatenMitNaehrwertenDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (fields: ZutatenMitNaehrwerten['fields']) => Promise<void>;
  defaultValues?: ZutatenMitNaehrwerten['fields'];
  lebensmittel_stammdatenList: LebensmittelStammdaten[];
  enablePhotoScan?: boolean;
}

export function ZutatenMitNaehrwertenDialog({ open, onClose, onSubmit, defaultValues, lebensmittel_stammdatenList, enablePhotoScan = false }: ZutatenMitNaehrwertenDialogProps) {
  const [fields, setFields] = useState<Partial<ZutatenMitNaehrwerten['fields']>>({});
  const [saving, setSaving] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setFields(defaultValues ?? {});
      setPreview(null);
      setScanSuccess(false);
    }
  }, [open, defaultValues]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await onSubmit(fields as ZutatenMitNaehrwerten['fields']);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoScan(file: File) {
    setScanning(true);
    setScanSuccess(false);
    try {
      const uri = await fileToDataUri(file);
      if (file.type.startsWith('image/')) setPreview(uri);
      const schema = `{\n  "lebensmittel_referenz": string | null, // Name des Lebensmittel-Stammdaten-Eintrags (z.B. "Jonas Schmidt")\n  "portionsgroesse": number | null, // Portionsgröße (in Gramm)\n  "kalorien": number | null, // Kalorien (kcal)\n  "protein": number | null, // Protein (g)\n  "kohlenhydrate": number | null, // Kohlenhydrate (g)\n  "fett": number | null, // Fett (g)\n  "ballaststoffe": number | null, // Ballaststoffe (g)\n  "vitamin_c": number | null, // Vitamin C (mg)\n  "calcium": number | null, // Calcium (mg)\n  "eisen": number | null, // Eisen (mg)\n  "natrium": number | null, // Natrium (mg)\n  "notizen": string | null, // Notizen (optional)\n}`;
      const raw = await extractFromPhoto<Record<string, unknown>>(uri, schema);
      setFields(prev => {
        const merged = { ...prev } as Record<string, unknown>;
        function matchName(name: string, candidates: string[]): boolean {
          const n = name.toLowerCase().trim();
          return candidates.some(c => c.toLowerCase().includes(n) || n.includes(c.toLowerCase()));
        }
        const applookupKeys = new Set<string>(["lebensmittel_referenz"]);
        for (const [k, v] of Object.entries(raw)) {
          if (applookupKeys.has(k)) continue;
          if (v != null && (merged[k] == null || merged[k] === '')) merged[k] = v;
        }
        const lebensmittel_referenzName = raw['lebensmittel_referenz'] as string | null;
        if (lebensmittel_referenzName && !merged['lebensmittel_referenz']) {
          const lebensmittel_referenzMatch = lebensmittel_stammdatenList.find(r => matchName(lebensmittel_referenzName!, [String(r.fields.lebensmittel_name ?? '')]));
          if (lebensmittel_referenzMatch) merged['lebensmittel_referenz'] = createRecordUrl(APP_IDS.LEBENSMITTEL_STAMMDATEN, lebensmittel_referenzMatch.record_id);
        }
        return merged as Partial<ZutatenMitNaehrwerten['fields']>;
      });
      setScanSuccess(true);
      setTimeout(() => setScanSuccess(false), 3000);
    } catch (err) {
      console.error('Scan fehlgeschlagen:', err);
    } finally {
      setScanning(false);
    }
  }

  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) handlePhotoScan(f);
    e.target.value = '';
  }

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && (file.type.startsWith('image/') || file.type === 'application/pdf')) {
      handlePhotoScan(file);
    }
  }, []);

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{defaultValues ? 'Zutaten mit Nährwerten bearbeiten' : 'Zutaten mit Nährwerten hinzufügen'}</DialogTitle>
        </DialogHeader>

        {enablePhotoScan && (
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-sm font-medium">
              <Sparkles className="h-4 w-4 text-primary" />
              KI-Erkennung
              <span className="text-muted-foreground font-normal">(füllt Felder automatisch aus)</span>
            </div>

            <input ref={fileInputRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={handleFileSelect} />
            <input ref={cameraInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFileSelect} />

            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => !scanning && fileInputRef.current?.click()}
              className={`
                relative rounded-xl border-2 border-dashed transition-all duration-200 cursor-pointer
                ${scanning
                  ? 'border-primary/40 bg-primary/5'
                  : scanSuccess
                    ? 'border-green-500/40 bg-green-50/50 dark:bg-green-950/20'
                    : dragOver
                      ? 'border-primary bg-primary/10 scale-[1.01]'
                      : 'border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/50'
                }
              `}
            >
              {scanning ? (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center">
                    <Loader2 className="h-7 w-7 text-primary animate-spin" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">KI analysiert...</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Felder werden automatisch ausgefüllt</p>
                  </div>
                </div>
              ) : scanSuccess ? (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                    <CheckCircle2 className="h-7 w-7 text-green-600 dark:text-green-400" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium text-green-700 dark:text-green-400">Felder ausgefüllt!</p>
                    <p className="text-xs text-muted-foreground mt-0.5">Prüfe die Werte und passe sie ggf. an</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 gap-3">
                  <div className="h-14 w-14 rounded-full bg-primary/8 flex items-center justify-center">
                    <ImagePlus className="h-7 w-7 text-primary/70" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-medium">Foto oder Dokument hochladen</p>
                  </div>
                </div>
              )}

              {preview && !scanning && (
                <div className="absolute top-2 right-2">
                  <div className="relative group">
                    <img src={preview} alt="" className="h-10 w-10 rounded-md object-cover border shadow-sm" />
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setPreview(null); }}
                      className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-muted-foreground/80 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <Button type="button" variant="outline" size="sm" className="flex-1 h-9 text-xs" disabled={scanning}
                onClick={e => { e.stopPropagation(); cameraInputRef.current?.click(); }}>
                <Camera className="h-3.5 w-3.5 mr-1.5" />Kamera
              </Button>
              <Button type="button" variant="outline" size="sm" className="flex-1 h-9 text-xs" disabled={scanning}
                onClick={e => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                <Upload className="h-3.5 w-3.5 mr-1.5" />Foto wählen
              </Button>
              <Button type="button" variant="outline" size="sm" className="flex-1 h-9 text-xs" disabled={scanning}
                onClick={e => {
                  e.stopPropagation();
                  if (fileInputRef.current) {
                    fileInputRef.current.accept = 'application/pdf,.pdf';
                    fileInputRef.current.click();
                    setTimeout(() => { if (fileInputRef.current) fileInputRef.current.accept = 'image/*,application/pdf'; }, 100);
                  }
                }}>
                <FileText className="h-3.5 w-3.5 mr-1.5" />Dokument
              </Button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="lebensmittel_referenz">Lebensmittel</Label>
            <Select
              value={extractRecordId(fields.lebensmittel_referenz) ?? 'none'}
              onValueChange={v => setFields(f => ({ ...f, lebensmittel_referenz: v === 'none' ? undefined : createRecordUrl(APP_IDS.LEBENSMITTEL_STAMMDATEN, v) }))}
            >
              <SelectTrigger id="lebensmittel_referenz"><SelectValue placeholder="Auswählen..." /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">—</SelectItem>
                {lebensmittel_stammdatenList.map(r => (
                  <SelectItem key={r.record_id} value={r.record_id}>
                    {r.fields.lebensmittel_name ?? r.record_id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="portionsgroesse">Portionsgröße (in Gramm)</Label>
            <Input
              id="portionsgroesse"
              type="number"
              value={fields.portionsgroesse ?? ''}
              onChange={e => setFields(f => ({ ...f, portionsgroesse: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kalorien">Kalorien (kcal)</Label>
            <Input
              id="kalorien"
              type="number"
              value={fields.kalorien ?? ''}
              onChange={e => setFields(f => ({ ...f, kalorien: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="protein">Protein (g)</Label>
            <Input
              id="protein"
              type="number"
              value={fields.protein ?? ''}
              onChange={e => setFields(f => ({ ...f, protein: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kohlenhydrate">Kohlenhydrate (g)</Label>
            <Input
              id="kohlenhydrate"
              type="number"
              value={fields.kohlenhydrate ?? ''}
              onChange={e => setFields(f => ({ ...f, kohlenhydrate: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fett">Fett (g)</Label>
            <Input
              id="fett"
              type="number"
              value={fields.fett ?? ''}
              onChange={e => setFields(f => ({ ...f, fett: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ballaststoffe">Ballaststoffe (g)</Label>
            <Input
              id="ballaststoffe"
              type="number"
              value={fields.ballaststoffe ?? ''}
              onChange={e => setFields(f => ({ ...f, ballaststoffe: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="vitamin_c">Vitamin C (mg)</Label>
            <Input
              id="vitamin_c"
              type="number"
              value={fields.vitamin_c ?? ''}
              onChange={e => setFields(f => ({ ...f, vitamin_c: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="calcium">Calcium (mg)</Label>
            <Input
              id="calcium"
              type="number"
              value={fields.calcium ?? ''}
              onChange={e => setFields(f => ({ ...f, calcium: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="eisen">Eisen (mg)</Label>
            <Input
              id="eisen"
              type="number"
              value={fields.eisen ?? ''}
              onChange={e => setFields(f => ({ ...f, eisen: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="natrium">Natrium (mg)</Label>
            <Input
              id="natrium"
              type="number"
              value={fields.natrium ?? ''}
              onChange={e => setFields(f => ({ ...f, natrium: e.target.value ? Number(e.target.value) : undefined }))}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="notizen">Notizen (optional)</Label>
            <Textarea
              id="notizen"
              value={fields.notizen ?? ''}
              onChange={e => setFields(f => ({ ...f, notizen: e.target.value }))}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Abbrechen</Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Speichern...' : defaultValues ? 'Speichern' : 'Erstellen'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}