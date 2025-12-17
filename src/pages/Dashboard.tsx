import { useEffect, useState } from 'react';
import { LivingAppsService } from '@/services/livingAppsService';
import type { Notiz } from '@/types/app';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { PlusCircle, StickyNote, Calendar, Search, Trash2, Edit, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { de } from 'date-fns/locale';

export default function Dashboard() {
  const [notizen, setNotizen] = useState<Notiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingNotiz, setEditingNotiz] = useState<Notiz | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    titel: '',
    notizinhalt: '',
    datum: new Date().toISOString().split('T')[0], // YYYY-MM-DD
  });

  // Load data
  useEffect(() => {
    loadNotizen();
  }, []);

  async function loadNotizen() {
    try {
      setLoading(true);
      setError(null);
      const data = await LivingAppsService.getNotiz();
      // Sortiere nach Datum absteigend (neueste zuerst)
      const sorted = data.sort((a, b) => {
        const dateA = a.fields.datum ? new Date(a.fields.datum).getTime() : 0;
        const dateB = b.fields.datum ? new Date(b.fields.datum).getTime() : 0;
        return dateB - dateA;
      });
      setNotizen(sorted);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Fehler beim Laden der Notizen');
    } finally {
      setLoading(false);
    }
  }

  // Create new note
  async function handleCreate() {
    try {
      setSubmitting(true);
      await LivingAppsService.createNotizEntry({
        titel: formData.titel,
        notizinhalt: formData.notizinhalt,
        datum: formData.datum, // date/date format: YYYY-MM-DD
      });
      await loadNotizen();
      setIsCreateDialogOpen(false);
      // Reset form
      setFormData({
        titel: '',
        notizinhalt: '',
        datum: new Date().toISOString().split('T')[0],
      });
    } catch (err) {
      alert(`Fehler beim Erstellen: ${err instanceof Error ? err.message : 'Unbekannter Fehler'}`);
    } finally {
      setSubmitting(false);
    }
  }

  // Update existing note
  async function handleUpdate() {
    if (!editingNotiz) return;

    try {
      setSubmitting(true);
      await LivingAppsService.updateNotizEntry(editingNotiz.record_id, {
        titel: formData.titel,
        notizinhalt: formData.notizinhalt,
        datum: formData.datum,
      });
      await loadNotizen();
      setIsEditDialogOpen(false);
      setEditingNotiz(null);
      setFormData({
        titel: '',
        notizinhalt: '',
        datum: new Date().toISOString().split('T')[0],
      });
    } catch (err) {
      alert(`Fehler beim Aktualisieren: ${err instanceof Error ? err.message : 'Unbekannter Fehler'}`);
    } finally {
      setSubmitting(false);
    }
  }

  // Delete note
  async function handleDelete(id: string) {
    if (!confirm('Notiz wirklich löschen?')) return;

    try {
      await LivingAppsService.deleteNotizEntry(id);
      await loadNotizen();
    } catch (err) {
      alert(`Fehler beim Löschen: ${err instanceof Error ? err.message : 'Unbekannter Fehler'}`);
    }
  }

  // Open edit dialog
  function openEditDialog(notiz: Notiz) {
    setEditingNotiz(notiz);
    setFormData({
      titel: notiz.fields.titel || '',
      notizinhalt: notiz.fields.notizinhalt || '',
      datum: notiz.fields.datum ? notiz.fields.datum.split('T')[0] : new Date().toISOString().split('T')[0],
    });
    setIsEditDialogOpen(true);
  }

  // Filter notizen based on search
  const filteredNotizen = notizen.filter((notiz) => {
    const searchLower = searchQuery.toLowerCase();
    const titel = notiz.fields.titel?.toLowerCase() || '';
    const inhalt = notiz.fields.notizinhalt?.toLowerCase() || '';
    return titel.includes(searchLower) || inhalt.includes(searchLower);
  });

  // Calculate KPIs
  const totalNotizen = notizen.length;
  const neuesteNotiz = notizen.length > 0 ? notizen[0] : null;
  const aeltesteNotiz = notizen.length > 0 ? notizen[notizen.length - 1] : null;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="text-red-600">Fehler</CardTitle>
          </CardHeader>
          <CardContent>
            <p>{error}</p>
            <Button onClick={loadNotizen} className="mt-4">
              Erneut versuchen
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notizblock Dashboard</h1>
          <p className="text-muted-foreground">Verwalte deine Notizen effizient</p>
        </div>

        {/* Create Button */}
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button size="lg" className="gap-2">
              <PlusCircle className="w-5 h-5" />
              Neue Notiz
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Neue Notiz erstellen</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="titel">Titel</Label>
                <Input
                  id="titel"
                  placeholder="Notiz-Titel eingeben..."
                  value={formData.titel}
                  onChange={(e) => setFormData({ ...formData, titel: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="datum">Datum</Label>
                <Input
                  id="datum"
                  type="date"
                  value={formData.datum}
                  onChange={(e) => setFormData({ ...formData, datum: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="notizinhalt">Notiz</Label>
                <Textarea
                  id="notizinhalt"
                  placeholder="Notiz-Inhalt eingeben..."
                  rows={8}
                  value={formData.notizinhalt}
                  onChange={(e) => setFormData({ ...formData, notizinhalt: e.target.value })}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)} disabled={submitting}>
                Abbrechen
              </Button>
              <Button onClick={handleCreate} disabled={submitting}>
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Erstellen'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Gesamt Notizen</CardTitle>
            <StickyNote className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalNotizen}</div>
            <p className="text-xs text-muted-foreground">
              {totalNotizen === 0 && 'Noch keine Notizen vorhanden'}
              {totalNotizen === 1 && '1 Notiz gespeichert'}
              {totalNotizen > 1 && `${totalNotizen} Notizen gespeichert`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Neueste Notiz</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {neuesteNotiz?.fields.datum
                ? format(new Date(neuesteNotiz.fields.datum), 'dd.MM.yyyy', { locale: de })
                : '–'}
            </div>
            <p className="text-xs text-muted-foreground truncate">
              {neuesteNotiz?.fields.titel || 'Keine Notizen'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Älteste Notiz</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {aeltesteNotiz?.fields.datum
                ? format(new Date(aeltesteNotiz.fields.datum), 'dd.MM.yyyy', { locale: de })
                : '–'}
            </div>
            <p className="text-xs text-muted-foreground truncate">
              {aeltesteNotiz?.fields.titel || 'Keine Notizen'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="pt-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Notizen durchsuchen..."
              className="pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardContent>
      </Card>

      {/* Notes Timeline */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">
          Alle Notizen {searchQuery && `(${filteredNotizen.length} gefunden)`}
        </h2>

        {filteredNotizen.length === 0 && (
          <Card>
            <CardContent className="py-12 text-center">
              <StickyNote className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">
                {searchQuery ? 'Keine Notizen gefunden' : 'Noch keine Notizen vorhanden'}
              </h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery
                  ? 'Versuche einen anderen Suchbegriff'
                  : 'Erstelle deine erste Notiz mit dem Button oben'}
              </p>
              {!searchQuery && (
                <Button onClick={() => setIsCreateDialogOpen(true)}>
                  <PlusCircle className="w-4 h-4 mr-2" />
                  Erste Notiz erstellen
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {filteredNotizen.map((notiz) => (
          <Card key={notiz.record_id} className="hover:shadow-md transition-shadow">
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <CardTitle className="text-xl">
                    {notiz.fields.titel || 'Ohne Titel'}
                  </CardTitle>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="w-4 h-4" />
                    {notiz.fields.datum
                      ? format(new Date(notiz.fields.datum), 'PPP', { locale: de })
                      : 'Kein Datum'}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => openEditDialog(notiz)}
                  >
                    <Edit className="w-4 h-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => handleDelete(notiz.record_id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            {notiz.fields.notizinhalt && (
              <CardContent>
                <p className="whitespace-pre-wrap text-sm leading-relaxed">
                  {notiz.fields.notizinhalt}
                </p>
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Notiz bearbeiten</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-titel">Titel</Label>
              <Input
                id="edit-titel"
                placeholder="Notiz-Titel eingeben..."
                value={formData.titel}
                onChange={(e) => setFormData({ ...formData, titel: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-datum">Datum</Label>
              <Input
                id="edit-datum"
                type="date"
                value={formData.datum}
                onChange={(e) => setFormData({ ...formData, datum: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-notizinhalt">Notiz</Label>
              <Textarea
                id="edit-notizinhalt"
                placeholder="Notiz-Inhalt eingeben..."
                rows={8}
                value={formData.notizinhalt}
                onChange={(e) => setFormData({ ...formData, notizinhalt: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsEditDialogOpen(false);
                setEditingNotiz(null);
              }}
              disabled={submitting}
            >
              Abbrechen
            </Button>
            <Button onClick={handleUpdate} disabled={submitting}>
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Speichern'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
