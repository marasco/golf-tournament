"use client";

import { netScore, playingHandicap } from "@/lib/handicap";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Event, Player, ScoreWithDetails, Tournament } from "@/lib/types";
import { Trash2 } from "lucide-react";
import { useState } from "react";

interface ScoreFormProps {
  players: Player[];
  events: Event[];
  scores: ScoreWithDetails[];
  tournaments: Tournament[];
}

const TOURNAMENT_KEY = "admin_score_tournament";
const EVENT_KEY = "admin_score_event";

function readStored(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function store(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

export function ScoreForm({
  players,
  events,
  scores: initialScores,
  tournaments,
}: ScoreFormProps) {
  const [scores, setScores] = useState(initialScores);
  // Recuerda la última selección; si no hay, el torneo activo más reciente.
  // "" = todos los torneos
  const [tournamentId, setTournamentId] = useState(() => {
    const stored = readStored(TOURNAMENT_KEY);
    if (stored === "" || tournaments.some((t) => t.id === stored)) {
      return stored as string;
    }
    return tournaments.find((t) => t.is_active)?.id ?? "";
  });
  const [playerId, setPlayerId] = useState("");
  const [eventId, setEventId] = useState(() => {
    const stored = events.find((e) => e.id === readStored(EVENT_KEY));
    if (!stored) return "";
    return !tournamentId || stored.tournament_id === tournamentId
      ? stored.id
      : "";
  });
  const [handicap, setHandicap] = useState("");
  const [grossScore, setGrossScore] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const inTournament = (event: Event) =>
    !tournamentId || event.tournament_id === tournamentId;
  const visibleEvents = events.filter(inTournament);
  const visibleScores = scores.filter((s) => inTournament(s.event));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerId || !eventId || !handicap || !grossScore) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/admin/api/scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          player_id: playerId,
          event_id: eventId,
          handicap: parseInt(handicap),
          gross_score: parseInt(grossScore),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to create score");
      }

      const newScore = await response.json();
      const player = players.find((p) => p.id === playerId);
      const event = events.find((e) => e.id === eventId);

      if (player && event) {
        setScores([
          ...scores,
          { ...newScore, player, event },
        ]);
      }

      // La jornada queda elegida para cargar el siguiente jugador
      setPlayerId("");
      setHandicap("");
      setGrossScore("");
    } catch (err: any) {
      setError(err.message || "Failed to create score");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this score?")) return;

    try {
      const response = await fetch(`/admin/api/scores/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("Failed to delete score");

      setScores(scores.filter((s) => s.id !== id));
    } catch (err) {
      setError("Failed to delete score");
      console.error(err);
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="space-y-3">
        <Select
          value={tournamentId}
          onChange={(e) => {
            setTournamentId(e.target.value);
            setEventId("");
            store(TOURNAMENT_KEY, e.target.value);
            store(EVENT_KEY, "");
          }}
        >
          <option value="">Todos los torneos</option>
          {tournaments.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({t.year})
            </option>
          ))}
        </Select>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Select value={playerId} onChange={(e) => setPlayerId(e.target.value)}>
            <option value="">Select Player</option>
            {players.map((player) => (
              <option key={player.id} value={player.id}>
                {player.name}
              </option>
            ))}
          </Select>

          <Select
            value={eventId}
            onChange={(e) => {
              setEventId(e.target.value);
              store(EVENT_KEY, e.target.value);
            }}
          >
            <option value="">Select Event</option>
            {visibleEvents.map((event) => (
              <option key={event.id} value={event.id}>
                {event.name} ({event.date.split("-").reverse().slice(0, 2).join("/")})
              </option>
            ))}
          </Select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Input
            type="number"
            placeholder="Handicap"
            value={handicap}
            onChange={(e) => setHandicap(e.target.value)}
            min="0"
            max="54"
          />
          <Input
            type="number"
            placeholder="Gross Score"
            value={grossScore}
            onChange={(e) => setGrossScore(e.target.value)}
            min="1"
            max="200"
          />
        </div>

        {visibleEvents.length === 0 && (
          <p className="text-sm text-gray-500">
            Este torneo todavía no tiene jornadas cargadas.
          </p>
        )}

        <Button
          type="submit"
          disabled={
            loading || !playerId || !eventId || !handicap || !grossScore
          }
        >
          {loading ? "Adding..." : "Add Score"}
        </Button>
      </form>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      <div className="bg-white rounded-lg border divide-y">
        {visibleScores.length === 0 ? (
          <div className="px-4 py-8 text-center text-gray-500">
            No scores yet. Add one above.
          </div>
        ) : (
          visibleScores.map((score) => {
            const allowance = tournaments.find(
              (t) => t.id === score.event.tournament_id
            )?.handicap_allowance;
            const net = netScore(score.gross_score, score.handicap, allowance);
            const applied = playingHandicap(score.handicap, allowance);
            return (
              <div
                key={score.id}
                className="px-4 py-3 flex items-center justify-between hover:bg-gray-50"
              >
                <div className="flex-1">
                  <div className="font-medium">{score.player.name}</div>
                  <div className="text-sm text-gray-600">
                    {score.event.name} • Gross: {score.gross_score} • Handicap:{" "}
                    {score.handicap}
                    {applied !== score.handicap && ` (${allowance}% = ${applied})`} • Net:{" "}
                    {net}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(score.id)}
                  className="text-red-600 hover:text-red-700 p-1"
                  title="Delete score"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
