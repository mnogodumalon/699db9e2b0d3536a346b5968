import { useState, useEffect } from 'react';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import type { ZutatenMitNaehrwerten, LebensmittelStammdaten } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import { Pencil, Trash2, Plus, Search } from 'lucide-react';
import { ZutatenMitNaehrwertenDialog } from '@/components/dialogs/ZutatenMitNaehrwertenDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN } from '@/config/ai-features';

export default function ZutatenMitNaehrwertenPage() {
  const [records, setRecords] = useState<ZutatenMitNaehrwerten[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ZutatenMitNaehrwerten | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ZutatenMitNaehrwerten | null>(null);
  const [lebensmittel_stammdatenList, setLebensmittelStammdatenList] = useState<LebensmittelStammdaten[]>([]);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [mainData, lebensmittel_stammdatenData] = await Promise.all([
        LivingAppsService.getZutatenMitNaehrwerten(),
        LivingAppsService.getLebensmittelStammdaten(),
      ]);
      setRecords(mainData);
      setLebensmittelStammdatenList(lebensmittel_stammdatenData);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(fields: ZutatenMitNaehrwerten['fields']) {
    await LivingAppsService.createZutatenMitNaehrwertenEntry(fields);
    await loadData();
    setDialogOpen(false);
  }

  async function handleUpdate(fields: ZutatenMitNaehrwerten['fields']) {
    if (!editingRecord) return;
    await LivingAppsService.updateZutatenMitNaehrwertenEntry(editingRecord.record_id, fields);
    await loadData();
    setEditingRecord(null);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await LivingAppsService.deleteZutatenMitNaehrwertenEntry(deleteTarget.record_id);
    setRecords(prev => prev.filter(r => r.record_id !== deleteTarget.record_id));
    setDeleteTarget(null);
  }

  function getLebensmittelStammdatenDisplayName(url?: string) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return lebensmittel_stammdatenList.find(r => r.record_id === id)?.fields.lebensmittel_name ?? '—';
  }

  const filtered = records.filter(r => {
    if (!search) return true;
    const s = search.toLowerCase();
    return Object.values(r.fields).some(v => {
      if (v == null) return false;
      if (Array.isArray(v)) return v.some(item => typeof item === 'object' && item !== null && 'label' in item ? String((item as any).label).toLowerCase().includes(s) : String(item).toLowerCase().includes(s));
      if (typeof v === 'object' && 'label' in (v as any)) return String((v as any).label).toLowerCase().includes(s);
      return String(v).toLowerCase().includes(s);
    });
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <PageShell
      title="Zutaten mit Nährwerten"
      subtitle={`${records.length} Zutaten mit Nährwerten im System`}
      action={
        <Button onClick={() => setDialogOpen(true)} className="shrink-0">
          <Plus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="relative w-full max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Zutaten mit Nährwerten suchen..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>
      <div className="rounded-lg border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Lebensmittel</TableHead>
              <TableHead>Portionsgröße (in Gramm)</TableHead>
              <TableHead>Kalorien (kcal)</TableHead>
              <TableHead>Protein (g)</TableHead>
              <TableHead>Kohlenhydrate (g)</TableHead>
              <TableHead>Fett (g)</TableHead>
              <TableHead>Ballaststoffe (g)</TableHead>
              <TableHead>Vitamin C (mg)</TableHead>
              <TableHead>Calcium (mg)</TableHead>
              <TableHead>Eisen (mg)</TableHead>
              <TableHead>Natrium (mg)</TableHead>
              <TableHead>Notizen (optional)</TableHead>
              <TableHead className="w-24">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(record => (
              <TableRow key={record.record_id} className="hover:bg-muted/50 transition-colors">
                <TableCell>{getLebensmittelStammdatenDisplayName(record.fields.lebensmittel_referenz)}</TableCell>
                <TableCell>{record.fields.portionsgroesse ?? '—'}</TableCell>
                <TableCell>{record.fields.kalorien ?? '—'}</TableCell>
                <TableCell>{record.fields.protein ?? '—'}</TableCell>
                <TableCell>{record.fields.kohlenhydrate ?? '—'}</TableCell>
                <TableCell>{record.fields.fett ?? '—'}</TableCell>
                <TableCell>{record.fields.ballaststoffe ?? '—'}</TableCell>
                <TableCell>{record.fields.vitamin_c ?? '—'}</TableCell>
                <TableCell>{record.fields.calcium ?? '—'}</TableCell>
                <TableCell>{record.fields.eisen ?? '—'}</TableCell>
                <TableCell>{record.fields.natrium ?? '—'}</TableCell>
                <TableCell className="max-w-xs"><span className="truncate block">{record.fields.notizen ?? '—'}</span></TableCell>
                <TableCell>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => setEditingRecord(record)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(record)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell colSpan={13} className="text-center py-16 text-muted-foreground">
                  {search ? 'Keine Ergebnisse gefunden.' : 'Noch keine Zutaten mit Nährwerten. Jetzt hinzufügen!'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <ZutatenMitNaehrwertenDialog
        open={dialogOpen || !!editingRecord}
        onClose={() => { setDialogOpen(false); setEditingRecord(null); }}
        onSubmit={editingRecord ? handleUpdate : handleCreate}
        defaultValues={editingRecord?.fields}
        lebensmittel_stammdatenList={lebensmittel_stammdatenList}
        enablePhotoScan={AI_PHOTO_SCAN['ZutatenMitNaehrwerten']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Zutaten mit Nährwerten löschen"
        description="Soll dieser Eintrag wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden."
      />
    </PageShell>
  );
}