import { confirmedSpeakers } from "@/data/agenda2026";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ConfirmedSpeakers() {
  const speakers = confirmedSpeakers();
  return (
    <Card className="bg-card">
      <CardHeader>
        <CardTitle>Confirmed Speakers 2026 ({speakers.length})</CardTitle>
        <p className="text-sm text-muted-foreground">Everyone named in the 2026 agenda, sorted by surname.</p>
      </CardHeader>
      <CardContent>
        <ul className="divide-y divide-border">
          {speakers.map(sp => (
            <li key={sp.name} className="py-3">
              <p className="font-semibold text-foreground">{sp.name}</p>
              <ul className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                {sp.sessions.map((s, i) => (
                  <li key={i} className="pl-4 -indent-4">• {s.day} · {s.time} — {s.title}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
