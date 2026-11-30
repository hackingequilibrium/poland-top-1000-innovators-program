import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  defaultLocations2026,
  loadLocations2026,
  locationsByDay,
  updateLocation2026,
  validateLocation,
  type SummitLocation2026,
} from "@/lib/locations2026";

type EditableField = "event_date" | "venue" | "address" | "entrance" | "parking" | "maps_url" | "info_label" | "info_url";

const inputClass = "bg-background text-foreground";

export function Locations2026() {
  const [drafts, setDrafts] = useState<Record<number, SummitLocation2026>>(() => locationsByDay([]));
  const [saved, setSaved] = useState<Record<number, SummitLocation2026>>(() => locationsByDay([]));
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [savingDay, setSavingDay] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    try {
      const locations = await loadLocations2026();
      const byDay = locationsByDay(locations);
      setDrafts(byDay);
      setSaved(byDay);
    } catch (error) {
      console.error("Failed to load 2026 locations:", error);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const changeField = (dayNumber: number, field: EditableField, value: string) => {
    setDrafts((current) => ({
      ...current,
      [dayNumber]: { ...current[dayNumber], [field]: value },
    }));
  };

  const saveDay = async (dayNumber: number) => {
    const errorMessage = validateLocation(drafts[dayNumber]);
    if (errorMessage) {
      toast.error(errorMessage);
      return;
    }
    setSavingDay(dayNumber);
    try {
      const updated = await updateLocation2026(drafts[dayNumber]);
      setDrafts((current) => ({ ...current, [dayNumber]: updated }));
      setSaved((current) => ({ ...current, [dayNumber]: updated }));
      toast.success(`Day ${dayNumber} location saved`);
    } catch (error) {
      console.error(`Failed to save Day ${dayNumber} location:`, error);
      toast.error("Failed to save this location. Your edits are still here; please try again.");
    } finally {
      setSavingDay(null);
    }
  };

  const resetDay = (dayNumber: number) => {
    setDrafts((current) => ({ ...current, [dayNumber]: saved[dayNumber] }));
  };

  return (
    <div className="space-y-6">
      <Card className="bg-card">
        <CardHeader>
          <CardTitle>Locations 2026</CardTitle>
          <p className="text-sm text-muted-foreground">
            Edit each day's venue details. Saving a day updates the matching day on the public agenda.
          </p>
        </CardHeader>
      </Card>

      {loading ? (
        <Card className="bg-card">
          <CardContent className="flex items-center gap-3 py-10 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading locations…
          </CardContent>
        </Card>
      ) : loadError ? (
        <Card className="bg-card">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 py-8">
            <p className="text-sm text-muted-foreground">The location details could not be loaded.</p>
            <Button variant="outline" onClick={() => void load()}>Try again</Button>
          </CardContent>
        </Card>
      ) : (
        defaultLocations2026.map(({ day_number: dayNumber }) => {
          const location = drafts[dayNumber];
          const dirty = JSON.stringify(location) !== JSON.stringify(saved[dayNumber]);
          const saving = savingDay === dayNumber;
          const id = (field: EditableField) => `day-${dayNumber}-${field}`;

          return (
            <Card key={dayNumber} className="bg-card">
              <CardHeader className="border-b border-border">
                <CardTitle className="text-xl">{location.day_label}</CardTitle>
                <p className="text-sm text-muted-foreground">Changes apply only to this day's agenda section.</p>
              </CardHeader>
              <CardContent className="space-y-5 pt-6">
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor={id("event_date")}>Date</Label>
                    <Input id={id("event_date")} className={inputClass} value={location.event_date} onChange={(event) => changeField(dayNumber, "event_date", event.target.value)} />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor={id("venue")}>Venue</Label>
                    <Textarea id={id("venue")} className={inputClass} rows={2} value={location.venue} onChange={(event) => changeField(dayNumber, "venue", event.target.value)} />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor={id("address")}>Address</Label>
                    <Input id={id("address")} className={inputClass} value={location.address} onChange={(event) => changeField(dayNumber, "address", event.target.value)} />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor={id("entrance")}>Entrance <span className="font-normal text-muted-foreground">(optional)</span></Label>
                    <Textarea id={id("entrance")} className={inputClass} rows={2} value={location.entrance} onChange={(event) => changeField(dayNumber, "entrance", event.target.value)} />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor={id("parking")}>Parking</Label>
                    <Textarea id={id("parking")} className={inputClass} rows={3} value={location.parking} onChange={(event) => changeField(dayNumber, "parking", event.target.value)} />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <Label htmlFor={id("maps_url")}>Google Maps URL</Label>
                    <Input id={id("maps_url")} className={inputClass} type="url" value={location.maps_url} onChange={(event) => changeField(dayNumber, "maps_url", event.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={id("info_label")}>Additional link label <span className="font-normal text-muted-foreground">(optional)</span></Label>
                    <Input id={id("info_label")} className={inputClass} value={location.info_label} onChange={(event) => changeField(dayNumber, "info_label", event.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={id("info_url")}>Additional link URL <span className="font-normal text-muted-foreground">(optional)</span></Label>
                    <Input id={id("info_url")} className={inputClass} type="url" value={location.info_url} onChange={(event) => changeField(dayNumber, "info_url", event.target.value)} />
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                  <p className="text-sm text-muted-foreground" role="status">
                    {saving ? "Saving…" : dirty ? "Unsaved changes" : "All changes saved"}
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" disabled={!dirty || saving} onClick={() => resetDay(dayNumber)}>Discard changes</Button>
                    <Button disabled={!dirty || saving} onClick={() => void saveDay(dayNumber)}>
                      {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                      Save Day {dayNumber}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
