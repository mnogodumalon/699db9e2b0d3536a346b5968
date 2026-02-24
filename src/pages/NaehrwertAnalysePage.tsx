import { useState, useEffect } from 'react';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import type { NaehrwertAnalyse, ZutatenMitNaehrwerten } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from '@/components/ui/table';
import { Pencil, Trash2, Plus, Search } from 'lucide-react';
import { NaehrwertAnalyseDialog } from '@/components/dialogs/NaehrwertAnalyseDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { PageShell } from '@/components/PageShell';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { format, parseISO } from 'date-fns';
import { de } from 'date-fns/locale';

function formatDate(d?: string) {
  if (!d) return '—';
  try { return format(parseISO(d), 'dd.MM.yyyy', { locale: de }); } catch { return d; }
}

export default function NaehrwertAnalysePage() {
  const [records, setRecords] = useState<NaehrwertAnalyse[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<NaehrwertAnalyse | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<NaehrwertAnalyse | null>(null);
  const [zutaten_mit_naehrwertenList, setZutatenMitNaehrwertenList] = useState<ZutatenMitNaehrwerten[]>([]);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [mainData, zutaten_mit_naehrwertenData] = await Promise.all([
        LivingAppsService.getNaehrwertAnalyse(),
        LivingAppsService.getZutatenMitNaehrwerten(),
      ]);
      setRecords(mainData);
      setZutatenMitNaehrwertenList(zutaten_mit_naehrwertenData);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(fields: NaehrwertAnalyse['fields']) {
    await LivingAppsService.createNaehrwertAnalyseEntry(fields);
    await loadData();
    setDialogOpen(false);
  }

  async function handleUpdate(fields: NaehrwertAnalyse['fields']) {
    if (!editingRecord) return;
    await LivingAppsService.updateNaehrwertAnalyseEntry(editingRecord.record_id, fields);
    await loadData();
    setEditingRecord(null);
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await LivingAppsService.deleteNaehrwertAnalyseEntry(deleteTarget.record_id);
    setRecords(prev => prev.filter(r => r.record_id !== deleteTarget.record_id));
    setDeleteTarget(null);
  }

  function getZutatenMitNaehrwertenDisplayName(url?: string) {
    if (!url) return '—';
    const id = extractRecordId(url);
    return zutaten_mit_naehrwertenList.find(r => r.record_id === id)?.fields.notizen ?? '—';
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
      title="Nährwert-Analyse"
      subtitle={`${records.length} Nährwert-Analyse im System`}
      action={
        <Button onClick={() => setDialogOpen(true)} className="shrink-0">
          <Plus className="h-4 w-4 mr-2" /> Hinzufügen
        </Button>
      }
    >
      <div className="relative w-full max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Nährwert-Analyse suchen..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>
      <div className="rounded-lg border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Analysedatum</TableHead>
              <TableHead>Zutaten auswählen</TableHead>
              <TableHead>Notizen zur Analyse (optional)</TableHead>
              <TableHead className="w-24">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(record => (
              <TableRow key={record.record_id} className="hover:bg-muted/50 transition-colors">
                <TableCell className="text-muted-foreground">{formatDate(record.fields.analysedatum)}</TableCell>
                <TableCell>{getZutatenMitNaehrwertenDisplayName(record.fields.ausgewaehlte_zutaten)}</TableCell>
                <TableCell className="max-w-xs"><span className="truncate block">{record.fields.analyse_notizen ?? '—'}</span></TableCell>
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
                <TableCell colSpan={4} className="text-center py-16 text-muted-foreground">
                  {search ? 'Keine Ergebnisse gefunden.' : 'Noch keine Nährwert-Analyse. Jetzt hinzufügen!'}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <NaehrwertAnalyseDialog
        open={dialogOpen || !!editingRecord}
        onClose={() => { setDialogOpen(false); setEditingRecord(null); }}
        onSubmit={editingRecord ? handleUpdate : handleCreate}
        defaultValues={editingRecord?.fields}
        zutaten_mit_naehrwertenList={zutaten_mit_naehrwertenList}
        enablePhotoScan={AI_PHOTO_SCAN['NaehrwertAnalyse']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Nährwert-Analyse löschen"
        description="Soll dieser Eintrag wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden."
      />
    </PageShell>
  );
}