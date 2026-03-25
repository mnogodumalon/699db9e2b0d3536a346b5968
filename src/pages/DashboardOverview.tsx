import { useState, useMemo, useCallback } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichZutatenMitNaehrwerten, enrichNaehrwertAnalyse } from '@/lib/enrich';
import type { LebensmittelStammdaten, ZutatenMitNaehrwerten } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { LivingAppsService, extractRecordId, createRecordUrl } from '@/services/livingAppsService';
import { formatDate, displayLookup } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { IconAlertCircle, IconPlus, IconEdit, IconTrash, IconSearch, IconApple, IconFlame, IconBarbell, IconBolt, IconActivity } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { LebensmittelStammdatenDialog } from '@/components/dialogs/LebensmittelStammdatenDialog';
import { ZutatenMitNaehrwertenDialog } from '@/components/dialogs/ZutatenMitNaehrwertenDialog';
import { NaehrwertAnalyseDialog } from '@/components/dialogs/NaehrwertAnalyseDialog';
import { AI_PHOTO_SCAN } from '@/config/ai-features';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const KATEGORIE_LABELS: Record<string, string> = {
  gemuese: 'Gemüse', fleisch: 'Fleisch', fisch: 'Fisch',
  milchprodukte: 'Milchprodukte', getreideprodukte: 'Getreideprodukte',
  obst: 'Obst', huelsenfruechte: 'Hülsenfrüchte', nuesse_samen: 'Nüsse & Samen',
  oele_fette: 'Öle & Fette', getraenke: 'Getränke', suessigkeiten: 'Süßigkeiten',
  sonstiges: 'Sonstiges',
};

const KATEGORIE_COLORS: Record<string, string> = {
  gemuese: 'bg-emerald-100 text-emerald-700',
  fleisch: 'bg-red-100 text-red-700',
  fisch: 'bg-blue-100 text-blue-700',
  milchprodukte: 'bg-yellow-100 text-yellow-700',
  getreideprodukte: 'bg-amber-100 text-amber-700',
  obst: 'bg-orange-100 text-orange-700',
  huelsenfruechte: 'bg-lime-100 text-lime-700',
  nuesse_samen: 'bg-stone-100 text-stone-700',
  oele_fette: 'bg-yellow-50 text-yellow-600',
  getraenke: 'bg-sky-100 text-sky-700',
  suessigkeiten: 'bg-pink-100 text-pink-700',
  sonstiges: 'bg-gray-100 text-gray-600',
};

type ActiveTab = 'lebensmittel' | 'zutaten' | 'analysen';

export default function DashboardOverview() {
  const {
    lebensmittelStammdaten, zutatenMitNaehrwerten, naehrwertAnalyse,
    lebensmittelStammdatenMap, zutatenMitNaehrwertenMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedZutaten = enrichZutatenMitNaehrwerten(zutatenMitNaehrwerten, { lebensmittelStammdatenMap });
  const enrichedAnalysen = enrichNaehrwertAnalyse(naehrwertAnalyse, { zutatenMitNaehrwertenMap });

  const [activeTab, setActiveTab] = useState<ActiveTab>('lebensmittel');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLebensmittel, setSelectedLebensmittel] = useState<LebensmittelStammdaten | null>(null);
  const [selectedZutat, setSelectedZutat] = useState<ZutatenMitNaehrwerten | null>(null);

  // Dialog states
  const [lebensmittelDialogOpen, setLebensmittelDialogOpen] = useState(false);
  const [editLebensmittel, setEditLebensmittel] = useState<LebensmittelStammdaten | null>(null);
  const [zutatenDialogOpen, setZutatenDialogOpen] = useState(false);
  const [editZutat, setEditZutat] = useState<ZutatenMitNaehrwerten | null>(null);
  const [analyseDialogOpen, setAnalyseDialogOpen] = useState(false);
  const [editAnalyse, setEditAnalyse] = useState<any | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: 'lebensmittel' | 'zutat' | 'analyse'; id: string } | null>(null);

  const filteredLebensmittel = useMemo(() => {
    if (!searchQuery.trim()) return lebensmittelStammdaten;
    const q = searchQuery.toLowerCase();
    return lebensmittelStammdaten.filter(l =>
      l.fields.lebensmittel_name?.toLowerCase().includes(q) ||
      (l.fields.kategorie && KATEGORIE_LABELS[l.fields.kategorie.key]?.toLowerCase().includes(q))
    );
  }, [lebensmittelStammdaten, searchQuery]);

  const filteredZutaten = useMemo(() => {
    if (!searchQuery.trim()) return enrichedZutaten;
    const q = searchQuery.toLowerCase();
    return enrichedZutaten.filter(z =>
      z.lebensmittel_referenzName.toLowerCase().includes(q) ||
      z.fields.notizen?.toLowerCase().includes(q)
    );
  }, [enrichedZutaten, searchQuery]);

  const filteredAnalysen = useMemo(() => {
    if (!searchQuery.trim()) return enrichedAnalysen;
    const q = searchQuery.toLowerCase();
    return enrichedAnalysen.filter(a =>
      a.fields.analysedatum?.includes(q) ||
      a.fields.analyse_notizen?.toLowerCase().includes(q) ||
      a.ausgewaehlte_zutatenName.toLowerCase().includes(q)
    );
  }, [enrichedAnalysen, searchQuery]);

  // Nutrition data for selected Lebensmittel (find its Zutat entry)
  const selectedNutrition = useMemo(() => {
    if (!selectedLebensmittel) return null;
    const url = createRecordUrl(APP_IDS.LEBENSMITTEL_STAMMDATEN, selectedLebensmittel.record_id);
    return enrichedZutaten.find(z => z.fields.lebensmittel_referenz === url) || null;
  }, [selectedLebensmittel, enrichedZutaten]);

  // Macro chart data for selected item
  const macroChartData = useMemo(() => {
    const src = selectedNutrition || (selectedZutat as any);
    if (!src) return [];
    const fields = src.fields;
    return [
      { name: 'Protein', value: fields.protein || 0, color: 'var(--chart-1, #6366f1)' },
      { name: 'Kohlenhydrate', value: fields.kohlenhydrate || 0, color: 'var(--chart-2, #f59e0b)' },
      { name: 'Fett', value: fields.fett || 0, color: 'var(--chart-3, #10b981)' },
      { name: 'Ballaststoffe', value: fields.ballaststoffe || 0, color: 'var(--chart-4, #8b5cf6)' },
    ];
  }, [selectedNutrition, selectedZutat]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.type === 'lebensmittel') {
        await LivingAppsService.deleteLebensmittelStammdatenEntry(deleteTarget.id);
        if (selectedLebensmittel?.record_id === deleteTarget.id) setSelectedLebensmittel(null);
      } else if (deleteTarget.type === 'zutat') {
        await LivingAppsService.deleteZutatenMitNaehrwertenEntry(deleteTarget.id);
        if (selectedZutat?.record_id === deleteTarget.id) setSelectedZutat(null);
      } else {
        await LivingAppsService.deleteNaehrwertAnalyseEntry(deleteTarget.id);
      }
      fetchAll();
    } finally {
      setDeleteTarget(null);
    }
  };

  const getKategorieKey = (val: any): string => {
    if (!val) return 'sonstiges';
    if (typeof val === 'object' && 'key' in val) return val.key;
    return String(val);
  };

  // KPI totals
  const totalKalorien = useMemo(() =>
    zutatenMitNaehrwerten.reduce((s, z) => s + (z.fields.kalorien || 0), 0),
    [zutatenMitNaehrwerten]
  );
  const avgProtein = useMemo(() => {
    const items = zutatenMitNaehrwerten.filter(z => z.fields.protein);
    if (!items.length) return 0;
    return Math.round(items.reduce((s, z) => s + (z.fields.protein || 0), 0) / items.length);
  }, [zutatenMitNaehrwerten]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  const displayNutrition = activeTab === 'zutaten' ? selectedZutat : selectedNutrition;
  const displayNutritionFields = displayNutrition?.fields;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground tracking-tight">Nährwert-Manager</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {lebensmittelStammdaten.length} Lebensmittel · {zutatenMitNaehrwerten.length} Nährwerteinträge · {naehrwertAnalyse.length} Analysen
          </p>
        </div>
        <div className="flex gap-2">
          {activeTab === 'lebensmittel' && (
            <Button size="sm" onClick={() => { setEditLebensmittel(null); setLebensmittelDialogOpen(true); }}>
              <IconPlus size={14} className="mr-1" /> Lebensmittel
            </Button>
          )}
          {activeTab === 'zutaten' && (
            <Button size="sm" onClick={() => { setEditZutat(null); setZutatenDialogOpen(true); }}>
              <IconPlus size={14} className="mr-1" /> Nährwerte
            </Button>
          )}
          {activeTab === 'analysen' && (
            <Button size="sm" onClick={() => { setEditAnalyse(null); setAnalyseDialogOpen(true); }}>
              <IconPlus size={14} className="mr-1" /> Analyse
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border bg-card p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
              <IconApple size={14} className="text-primary" />
            </div>
            <span className="text-xs text-muted-foreground font-medium">Lebensmittel</span>
          </div>
          <div className="text-2xl font-bold text-foreground">{lebensmittelStammdaten.length}</div>
          <div className="text-xs text-muted-foreground mt-1">in der Datenbank</div>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-orange-500/10 flex items-center justify-center">
              <IconFlame size={14} className="text-orange-500" />
            </div>
            <span className="text-xs text-muted-foreground font-medium">Ø Kalorien</span>
          </div>
          <div className="text-2xl font-bold text-foreground">
            {zutatenMitNaehrwerten.length > 0
              ? Math.round(totalKalorien / zutatenMitNaehrwerten.length)
              : '—'}
          </div>
          <div className="text-xs text-muted-foreground mt-1">kcal pro Eintrag</div>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-500/10 flex items-center justify-center">
              <IconBarbell size={14} className="text-indigo-500" />
            </div>
            <span className="text-xs text-muted-foreground font-medium">Ø Protein</span>
          </div>
          <div className="text-2xl font-bold text-foreground">{avgProtein || '—'}</div>
          <div className="text-xs text-muted-foreground mt-1">g pro Eintrag</div>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center">
              <IconActivity size={14} className="text-emerald-500" />
            </div>
            <span className="text-xs text-muted-foreground font-medium">Analysen</span>
          </div>
          <div className="text-2xl font-bold text-foreground">{naehrwertAnalyse.length}</div>
          <div className="text-xs text-muted-foreground mt-1">durchgeführt</div>
        </div>
      </div>

      {/* Main content: Tabs + List + Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Left: Tab list */}
        <div className="lg:col-span-3 rounded-2xl border bg-card overflow-hidden">
          {/* Tab bar */}
          <div className="flex border-b">
            {(['lebensmittel', 'zutaten', 'analysen'] as ActiveTab[]).map(tab => (
              <button
                key={tab}
                onClick={() => { setActiveTab(tab); setSearchQuery(''); }}
                className={`flex-1 py-3 text-xs font-semibold transition-colors ${
                  activeTab === tab
                    ? 'border-b-2 border-primary text-primary bg-primary/5'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab === 'lebensmittel' ? 'Lebensmittel' : tab === 'zutaten' ? 'Nährwerte' : 'Analysen'}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="p-3 border-b">
            <div className="relative">
              <IconSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Suchen..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-8 h-8 text-sm"
              />
            </div>
          </div>

          {/* List content */}
          <div className="max-h-[420px] overflow-y-auto divide-y">
            {activeTab === 'lebensmittel' && (
              filteredLebensmittel.length === 0 ? (
                <EmptyState text="Noch keine Lebensmittel" />
              ) : (
                filteredLebensmittel.map(item => {
                  const katKey = getKategorieKey(item.fields.kategorie);
                  const isSelected = selectedLebensmittel?.record_id === item.record_id;
                  return (
                    <div
                      key={item.record_id}
                      onClick={() => setSelectedLebensmittel(isSelected ? null : item)}
                      className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors group ${
                        isSelected ? 'bg-primary/5 border-l-2 border-primary' : 'hover:bg-accent/50'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-foreground truncate">
                          {item.fields.lebensmittel_name || '—'}
                        </div>
                        {item.fields.beschreibung && (
                          <div className="text-xs text-muted-foreground truncate mt-0.5">{item.fields.beschreibung}</div>
                        )}
                      </div>
                      {item.fields.kategorie && (
                        <Badge variant="secondary" className={`text-[10px] shrink-0 ${KATEGORIE_COLORS[katKey] || ''}`}>
                          {KATEGORIE_LABELS[katKey] || displayLookup(item.fields.kategorie)}
                        </Badge>
                      )}
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                        <button
                          className="p-1 rounded hover:bg-accent"
                          onClick={() => { setEditLebensmittel(item); setLebensmittelDialogOpen(true); }}
                        >
                          <IconEdit size={12} className="text-muted-foreground" />
                        </button>
                        <button
                          className="p-1 rounded hover:bg-destructive/10"
                          onClick={() => setDeleteTarget({ type: 'lebensmittel', id: item.record_id })}
                        >
                          <IconTrash size={12} className="text-destructive" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )
            )}

            {activeTab === 'zutaten' && (
              filteredZutaten.length === 0 ? (
                <EmptyState text="Noch keine Nährwerteinträge" />
              ) : (
                filteredZutaten.map(item => {
                  const isSelected = selectedZutat?.record_id === item.record_id;
                  return (
                    <div
                      key={item.record_id}
                      onClick={() => setSelectedZutat(isSelected ? null : item)}
                      className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors group ${
                        isSelected ? 'bg-primary/5 border-l-2 border-primary' : 'hover:bg-accent/50'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm text-foreground truncate">
                          {item.lebensmittel_referenzName || '—'}
                        </div>
                        <div className="flex gap-3 mt-1">
                          {item.fields.kalorien != null && (
                            <span className="text-xs text-orange-600 font-medium">{item.fields.kalorien} kcal</span>
                          )}
                          {item.fields.portionsgroesse != null && (
                            <span className="text-xs text-muted-foreground">{item.fields.portionsgroesse} g</span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2 shrink-0 text-xs text-muted-foreground">
                        {item.fields.protein != null && <span>P: {item.fields.protein}g</span>}
                        {item.fields.kohlenhydrate != null && <span>K: {item.fields.kohlenhydrate}g</span>}
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                        <button
                          className="p-1 rounded hover:bg-accent"
                          onClick={() => { setEditZutat(item); setZutatenDialogOpen(true); }}
                        >
                          <IconEdit size={12} className="text-muted-foreground" />
                        </button>
                        <button
                          className="p-1 rounded hover:bg-destructive/10"
                          onClick={() => setDeleteTarget({ type: 'zutat', id: item.record_id })}
                        >
                          <IconTrash size={12} className="text-destructive" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )
            )}

            {activeTab === 'analysen' && (
              filteredAnalysen.length === 0 ? (
                <EmptyState text="Noch keine Analysen" />
              ) : (
                filteredAnalysen.map(item => (
                  <div
                    key={item.record_id}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-accent/50 transition-colors group"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm text-foreground">
                        {item.fields.analysedatum ? formatDate(item.fields.analysedatum) : '—'}
                      </div>
                      <div className="text-xs text-muted-foreground truncate mt-0.5">
                        {item.ausgewaehlte_zutatenName || item.fields.analyse_notizen || '—'}
                      </div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        className="p-1 rounded hover:bg-accent"
                        onClick={() => { setEditAnalyse(item); setAnalyseDialogOpen(true); }}
                      >
                        <IconEdit size={12} className="text-muted-foreground" />
                      </button>
                      <button
                        className="p-1 rounded hover:bg-destructive/10"
                        onClick={() => setDeleteTarget({ type: 'analyse', id: item.record_id })}
                      >
                        <IconTrash size={12} className="text-destructive" />
                      </button>
                    </div>
                  </div>
                ))
              )
            )}
          </div>
        </div>

        {/* Right: Detail / Nutrition Panel */}
        <div className="lg:col-span-2 rounded-2xl border bg-card overflow-hidden">
          {!displayNutrition && activeTab !== 'analysen' ? (
            <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-center p-6">
              <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mb-3">
                <IconBolt size={18} className="text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">Nährwert-Details</p>
              <p className="text-xs text-muted-foreground mt-1">
                {activeTab === 'lebensmittel'
                  ? 'Lebensmittel auswählen, um Nährwerte zu sehen'
                  : 'Eintrag auswählen für Details'}
              </p>
            </div>
          ) : activeTab === 'analysen' ? (
            <div className="p-5">
              <h3 className="font-semibold text-sm text-foreground mb-4">Analyse-Übersicht</h3>
              {naehrwertAnalyse.length === 0 ? (
                <p className="text-xs text-muted-foreground">Noch keine Analysen vorhanden.</p>
              ) : (
                <div className="space-y-3">
                  {enrichedAnalysen.slice(0, 5).map(a => (
                    <div key={a.record_id} className="rounded-xl border bg-background p-3">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm">{a.fields.analysedatum ? formatDate(a.fields.analysedatum) : '—'}</span>
                      </div>
                      {a.fields.analyse_notizen && (
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{a.fields.analyse_notizen}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : displayNutritionFields ? (
            <div className="p-5 space-y-5">
              {/* Header */}
              <div>
                <h3 className="font-bold text-base text-foreground">
                  {activeTab === 'lebensmittel' && selectedLebensmittel
                    ? selectedLebensmittel.fields.lebensmittel_name
                    : activeTab === 'zutaten' && selectedZutat
                    ? enrichedZutaten.find(z => z.record_id === selectedZutat.record_id)?.lebensmittel_referenzName || '—'
                    : '—'}
                </h3>
                {displayNutritionFields.portionsgroesse != null && (
                  <p className="text-xs text-muted-foreground mt-0.5">Portion: {displayNutritionFields.portionsgroesse} g</p>
                )}
              </div>

              {/* Calories hero */}
              {displayNutritionFields.kalorien != null && (
                <div className="rounded-xl bg-orange-50 border border-orange-100 px-4 py-3 flex items-center gap-3">
                  <IconFlame size={20} className="text-orange-500 shrink-0" />
                  <div>
                    <div className="text-2xl font-bold text-orange-600">{displayNutritionFields.kalorien}</div>
                    <div className="text-xs text-orange-500">kcal</div>
                  </div>
                </div>
              )}

              {/* Macro bars chart */}
              {macroChartData.some(d => d.value > 0) && (
                <div>
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Makronährstoffe (g)</p>
                  <ResponsiveContainer width="100%" height={120}>
                    <BarChart data={macroChartData} layout="vertical" margin={{ left: 0, right: 20, top: 0, bottom: 0 }}>
                      <XAxis type="number" hide />
                      <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                      <Tooltip
                        contentStyle={{ backgroundColor: 'var(--background)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                        formatter={(v: any) => [`${v} g`]}
                      />
                      <Bar dataKey="value" radius={4}>
                        {macroChartData.map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              {/* Micro nutrients */}
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Mikronährstoffe</p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Vitamin C', value: displayNutritionFields.vitamin_c, unit: 'mg' },
                    { label: 'Calcium', value: displayNutritionFields.calcium, unit: 'mg' },
                    { label: 'Eisen', value: displayNutritionFields.eisen, unit: 'mg' },
                    { label: 'Natrium', value: displayNutritionFields.natrium, unit: 'mg' },
                  ].filter(m => m.value != null).map(m => (
                    <div key={m.label} className="rounded-lg bg-muted/40 px-3 py-2">
                      <div className="text-[10px] text-muted-foreground">{m.label}</div>
                      <div className="font-semibold text-sm">{m.value} <span className="text-xs font-normal text-muted-foreground">{m.unit}</span></div>
                    </div>
                  ))}
                </div>
                {[
                  displayNutritionFields.vitamin_c, displayNutritionFields.calcium,
                  displayNutritionFields.eisen, displayNutritionFields.natrium,
                ].every(v => v == null) && (
                  <p className="text-xs text-muted-foreground">Keine Mikronährstoffe eingetragen.</p>
                )}
              </div>

              {/* Notes */}
              {displayNutritionFields.notizen && (
                <div className="rounded-lg bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">{displayNutritionFields.notizen}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full min-h-[300px] text-center p-6">
              <div className="w-12 h-12 rounded-2xl bg-muted flex items-center justify-center mb-3">
                <IconBolt size={18} className="text-muted-foreground" />
              </div>
              <p className="text-sm font-medium text-foreground">Noch keine Nährwerte</p>
              <p className="text-xs text-muted-foreground mt-1">Für dieses Lebensmittel gibt es noch keine Nährwerteinträge.</p>
              <Button
                size="sm" variant="outline" className="mt-3"
                onClick={() => { setEditZutat(null); setZutatenDialogOpen(true); }}
              >
                <IconPlus size={12} className="mr-1" /> Nährwerte hinzufügen
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* Dialogs */}
      <LebensmittelStammdatenDialog
        open={lebensmittelDialogOpen}
        onClose={() => { setLebensmittelDialogOpen(false); setEditLebensmittel(null); }}
        onSubmit={async (fields) => {
          if (editLebensmittel) {
            await LivingAppsService.updateLebensmittelStammdatenEntry(editLebensmittel.record_id, fields);
          } else {
            await LivingAppsService.createLebensmittelStammdatenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editLebensmittel?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['LebensmittelStammdaten']}
      />

      <ZutatenMitNaehrwertenDialog
        open={zutatenDialogOpen}
        onClose={() => { setZutatenDialogOpen(false); setEditZutat(null); }}
        onSubmit={async (fields) => {
          if (editZutat) {
            await LivingAppsService.updateZutatenMitNaehrwertenEntry(editZutat.record_id, fields);
          } else {
            await LivingAppsService.createZutatenMitNaehrwertenEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editZutat?.fields}
        lebensmittel_stammdatenList={lebensmittelStammdaten}
        enablePhotoScan={AI_PHOTO_SCAN['ZutatenMitNaehrwerten']}
      />

      <NaehrwertAnalyseDialog
        open={analyseDialogOpen}
        onClose={() => { setAnalyseDialogOpen(false); setEditAnalyse(null); }}
        onSubmit={async (fields) => {
          if (editAnalyse) {
            await LivingAppsService.updateNaehrwertAnalyseEntry(editAnalyse.record_id, fields);
          } else {
            await LivingAppsService.createNaehrwertAnalyseEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editAnalyse?.fields}
        zutaten_mit_naehrwertenList={zutatenMitNaehrwerten}
        enablePhotoScan={AI_PHOTO_SCAN['NaehrwertAnalyse']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Eintrag löschen"
        description="Dieser Eintrag wird unwiderruflich gelöscht. Fortfahren?"
        onConfirm={handleDeleteConfirm}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center px-4">
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <Skeleton className="h-96 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
