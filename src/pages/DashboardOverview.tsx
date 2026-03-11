import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichBestellungen } from '@/lib/enrich';
import type { EnrichedBestellungen } from '@/types/enriched';
import { APP_IDS, LOOKUP_OPTIONS } from '@/types/app';
import { LivingAppsService, createRecordUrl } from '@/services/livingAppsService';
import { formatDate, formatCurrency } from '@/lib/formatters';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Plus, Package, Users, ShoppingCart, TrendingUp, ChevronRight, Edit2, Trash2, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { BestellungenDialog } from '@/components/dialogs/BestellungenDialog';
import { AI_PHOTO_SCAN } from '@/config/ai-features';

const STATUS_COLUMNS = [
  { key: 'neu', label: 'Neu', color: 'bg-blue-500/10 border-blue-500/30 text-blue-700 dark:text-blue-300' },
  { key: 'in_bearbeitung', label: 'In Bearbeitung', color: 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300' },
  { key: 'versandt', label: 'Versandt', color: 'bg-violet-500/10 border-violet-500/30 text-violet-700 dark:text-violet-300' },
  { key: 'geliefert', label: 'Geliefert', color: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300' },
  { key: 'storniert', label: 'Storniert', color: 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300' },
];

const STATUS_BADGE: Record<string, string> = {
  neu: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800',
  in_bearbeitung: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800',
  versandt: 'bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-950 dark:text-violet-300 dark:border-violet-800',
  geliefert: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800',
  storniert: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800',
};

export default function DashboardOverview() {
  const {
    produkte, kunden, bestellungen,
    produkteMap, kundenMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const enrichedBestellungen = enrichBestellungen(bestellungen, { kundenMap, produkteMap });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<EnrichedBestellungen | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<EnrichedBestellungen | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [activeStatus, setActiveStatus] = useState<string | null>(null);

  const stats = useMemo(() => {
    const total = bestellungen.length;
    const active = bestellungen.filter(b => {
      const k = b.fields.status?.key;
      return k === 'neu' || k === 'in_bearbeitung';
    }).length;
    const versandt = bestellungen.filter(b => b.fields.status?.key === 'versandt').length;
    const geliefert = bestellungen.filter(b => b.fields.status?.key === 'geliefert').length;
    return { total, active, versandt, geliefert };
  }, [bestellungen]);

  const groupedOrders = useMemo(() => {
    const groups: Record<string, EnrichedBestellungen[]> = {};
    STATUS_COLUMNS.forEach(col => { groups[col.key] = []; });
    enrichedBestellungen.forEach(b => {
      const key = b.fields.status?.key ?? 'neu';
      if (groups[key]) groups[key].push(b);
      else groups['neu'].push(b);
    });
    // Sort each column newest first
    Object.values(groups).forEach(arr =>
      arr.sort((a, b) => (b.fields.bestelldatum ?? '').localeCompare(a.fields.bestelldatum ?? ''))
    );
    return groups;
  }, [enrichedBestellungen]);

  const filteredColumns = activeStatus
    ? STATUS_COLUMNS.filter(c => c.key === activeStatus)
    : STATUS_COLUMNS;

  const handleCreate = async (fields: Record<string, unknown>) => {
    await LivingAppsService.createBestellungenEntry(fields as Parameters<typeof LivingAppsService.createBestellungenEntry>[0]);
    fetchAll();
  };

  const handleEdit = async (fields: Record<string, unknown>) => {
    if (!editRecord) return;
    await LivingAppsService.updateBestellungenEntry(editRecord.record_id, fields as Parameters<typeof LivingAppsService.updateBestellungenEntry>[1]);
    fetchAll();
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteBestellungenEntry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  };

  const handleMoveStatus = async (order: EnrichedBestellungen, newStatusKey: string) => {
    setMovingId(order.record_id);
    try {
      await LivingAppsService.updateBestellungenEntry(order.record_id, { status: newStatusKey as unknown as import('@/types/app').LookupValue });
      fetchAll();
    } finally {
      setMovingId(null);
    }
  };

  const getNextStatus = (current: string | undefined): string | null => {
    const keys = STATUS_COLUMNS.map(c => c.key);
    const idx = keys.indexOf(current ?? 'neu');
    if (idx < 0 || idx >= keys.length - 2) return null; // don't auto-advance to storniert
    return keys[idx + 1];
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Bestellübersicht</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {bestellungen.length} Bestellungen · {kunden.length} Kunden · {produkte.length} Produkte
          </p>
        </div>
        <Button
          onClick={() => { setEditRecord(null); setDialogOpen(true); }}
          className="flex items-center gap-2 shrink-0"
        >
          <Plus size={16} />
          Neue Bestellung
        </Button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Gesamt"
          value={String(stats.total)}
          description="Bestellungen"
          icon={<ShoppingCart size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Aktiv"
          value={String(stats.active)}
          description="In Bearbeitung"
          icon={<ClipboardList size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Versandt"
          value={String(stats.versandt)}
          description="Unterwegs"
          icon={<TrendingUp size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Geliefert"
          value={String(stats.geliefert)}
          description="Abgeschlossen"
          icon={<Package size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-xs font-medium text-muted-foreground mr-1">Filter:</span>
        <button
          onClick={() => setActiveStatus(null)}
          className={`text-xs px-3 py-1.5 rounded-full border transition-colors font-medium ${
            activeStatus === null
              ? 'bg-primary text-primary-foreground border-primary'
              : 'bg-background text-muted-foreground border-border hover:border-foreground/30'
          }`}
        >
          Alle ({bestellungen.length})
        </button>
        {STATUS_COLUMNS.map(col => (
          <button
            key={col.key}
            onClick={() => setActiveStatus(activeStatus === col.key ? null : col.key)}
            className={`text-xs px-3 py-1.5 rounded-full border transition-colors font-medium ${
              activeStatus === col.key
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background text-muted-foreground border-border hover:border-foreground/30'
            }`}
          >
            {col.label} ({groupedOrders[col.key]?.length ?? 0})
          </button>
        ))}
      </div>

      {/* Kanban Board */}
      <div className={`grid gap-4 ${activeStatus ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-3 xl:grid-cols-5'}`}>
        {filteredColumns.map(col => {
          const orders = groupedOrders[col.key] ?? [];
          return (
            <div key={col.key} className="flex flex-col min-h-0">
              {/* Column Header */}
              <div className={`flex items-center justify-between px-3 py-2.5 rounded-xl border mb-2 ${col.color}`}>
                <span className="text-xs font-semibold uppercase tracking-wider">{col.label}</span>
                <span className="text-xs font-bold tabular-nums bg-white/40 dark:bg-black/20 px-1.5 py-0.5 rounded-md">
                  {orders.length}
                </span>
              </div>

              {/* Cards */}
              <div className="flex flex-col gap-2 flex-1">
                {orders.length === 0 && (
                  <div className="border border-dashed border-border rounded-xl p-4 text-center">
                    <p className="text-xs text-muted-foreground">Keine Bestellungen</p>
                  </div>
                )}
                {orders.map(order => {
                  const nextStatus = getNextStatus(order.fields.status?.key);
                  const nextLabel = nextStatus
                    ? STATUS_COLUMNS.find(c => c.key === nextStatus)?.label
                    : null;
                  return (
                    <div
                      key={order.record_id}
                      className="bg-card border border-border rounded-xl p-3.5 hover:shadow-sm transition-shadow group"
                    >
                      {/* Order number + date */}
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-foreground truncate">
                            {order.fields.bestellnummer || `#${order.record_id.slice(-6).toUpperCase()}`}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {formatDate(order.fields.bestelldatum)}
                          </p>
                        </div>
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          <button
                            onClick={() => { setEditRecord(order); setDialogOpen(true); }}
                            className="p-1 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                            title="Bearbeiten"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            onClick={() => setDeleteTarget(order)}
                            className="p-1 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                            title="Löschen"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>

                      {/* Customer */}
                      {order.kundeName && (
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <Users size={11} className="text-muted-foreground shrink-0" />
                          <span className="text-xs text-foreground/80 truncate">{order.kundeName}</span>
                        </div>
                      )}

                      {/* Product */}
                      {order.produkteName && (
                        <div className="flex items-center gap-1.5 mb-2">
                          <Package size={11} className="text-muted-foreground shrink-0" />
                          <span className="text-xs text-muted-foreground truncate">{order.produkteName}</span>
                        </div>
                      )}

                      {/* Delivery city */}
                      {order.fields.liefer_stadt && (
                        <p className="text-xs text-muted-foreground mb-2 truncate">
                          📦 {order.fields.liefer_stadt}
                          {order.fields.liefer_postleitzahl ? `, ${order.fields.liefer_postleitzahl}` : ''}
                        </p>
                      )}

                      {/* Advance status button */}
                      {nextLabel && col.key !== 'storniert' && (
                        <button
                          onClick={() => handleMoveStatus(order, nextStatus!)}
                          disabled={movingId === order.record_id}
                          className="mt-1 w-full flex items-center justify-center gap-1 py-1 rounded-lg text-xs font-medium border border-dashed border-primary/40 text-primary/70 hover:border-primary hover:text-primary hover:bg-primary/5 transition-colors disabled:opacity-40"
                        >
                          {movingId === order.record_id ? (
                            <span>Wird gespeichert…</span>
                          ) : (
                            <>
                              <span>→ {nextLabel}</span>
                              <ChevronRight size={11} />
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}

                {/* Add new in this status */}
                <button
                  onClick={() => {
                    setEditRecord(null);
                    setDialogOpen(true);
                  }}
                  className="mt-1 flex items-center justify-center gap-1.5 py-2 rounded-xl border border-dashed border-border text-xs text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-colors"
                >
                  <Plus size={12} />
                  Hinzufügen
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Orders Table (mobile-friendly) for storniert-free view */}
      {!activeStatus && bestellungen.length > 0 && (
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border">
            <h2 className="text-sm font-semibold text-foreground">Letzte Bestellungen</h2>
            <span className="text-xs text-muted-foreground">
              {enrichedBestellungen.slice(0, 8).length} von {bestellungen.length}
            </span>
          </div>
          <div className="divide-y divide-border">
            {enrichedBestellungen
              .sort((a, b) => (b.fields.bestelldatum ?? '').localeCompare(a.fields.bestelldatum ?? ''))
              .slice(0, 8)
              .map(order => {
                const statusKey = order.fields.status?.key ?? 'neu';
                const badgeClass = STATUS_BADGE[statusKey] ?? STATUS_BADGE['neu'];
                return (
                  <div key={order.record_id} className="flex items-center gap-3 px-5 py-3 hover:bg-accent/40 transition-colors group">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium text-foreground">
                          {order.fields.bestellnummer || `#${order.record_id.slice(-6).toUpperCase()}`}
                        </span>
                        <span className={`text-xs px-2 py-0.5 rounded-full border font-medium ${badgeClass}`}>
                          {order.fields.status?.label ?? 'Neu'}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        {order.kundeName && (
                          <span className="text-xs text-muted-foreground">{order.kundeName}</span>
                        )}
                        {order.produkteName && (
                          <span className="text-xs text-muted-foreground/60">· {order.produkteName}</span>
                        )}
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground shrink-0">
                      {formatDate(order.fields.bestelldatum)}
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                      <button
                        onClick={() => { setEditRecord(order); setDialogOpen(true); }}
                        className="p-1.5 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground transition-colors"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => setDeleteTarget(order)}
                        className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* Empty state */}
      {bestellungen.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
            <ShoppingCart size={24} className="text-primary" />
          </div>
          <div className="text-center">
            <h3 className="font-semibold text-foreground mb-1">Noch keine Bestellungen</h3>
            <p className="text-sm text-muted-foreground max-w-xs">
              Erstellen Sie Ihre erste Bestellung, um mit der Verwaltung zu beginnen.
            </p>
          </div>
          <Button onClick={() => { setEditRecord(null); setDialogOpen(true); }}>
            <Plus size={16} className="mr-2" />
            Erste Bestellung anlegen
          </Button>
        </div>
      )}

      {/* Create/Edit Dialog */}
      <BestellungenDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={async (fields) => {
          if (editRecord) {
            await handleEdit(fields as Record<string, unknown>);
          } else {
            await handleCreate(fields as Record<string, unknown>);
          }
        }}
        defaultValues={editRecord?.fields}
        kundenList={kunden}
        produkteList={produkte}
        enablePhotoScan={AI_PHOTO_SCAN['Bestellungen']}
      />

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        title="Bestellung löschen"
        description={`Bestellung "${deleteTarget?.fields.bestellnummer || deleteTarget?.record_id.slice(-6).toUpperCase()}" wirklich löschen?`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Skeleton className="h-8 w-52 mb-1" />
          <Skeleton className="h-4 w-36" />
        </div>
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="flex gap-2">
        {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-7 w-20 rounded-full" />)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-9 rounded-xl" />
            {[...Array(2)].map((_, j) => <Skeleton key={j} className="h-28 rounded-xl" />)}
          </div>
        ))}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
