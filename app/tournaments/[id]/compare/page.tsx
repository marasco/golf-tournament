import { DEFAULT_ALLOWANCE } from "@/lib/handicap";
import { supabaseClient } from "@/lib/supabase/client";
import { Player, Score, Tournament } from "@/lib/types";
import Link from "next/link";
import { CompareTable } from "./compare-table";

export default async function ComparePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [tournamentRes, eventsRes, playersRes] = await Promise.all([
    supabaseClient.from("tournaments").select("*").eq("id", id).single(),
    supabaseClient.from("events").select("id").eq("tournament_id", id),
    supabaseClient.from("players").select("*").order("name"),
  ]);

  const tournament = tournamentRes.data as Tournament | null;
  if (!tournament) {
    return (
      <div className="text-white text-center py-12">Torneo no encontrado.</div>
    );
  }

  const eventIds = (eventsRes.data || []).map((e) => e.id);
  const { data: scores } = eventIds.length
    ? await supabaseClient.from("scores").select("*").in("event_id", eventIds)
    : { data: [] };

  return (
    <div className="space-y-4">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-white drop-shadow-lg">
          Simulador · {tournament.name}
        </h1>
        <Link
          href={`/tournaments/${id}`}
          className="text-white/80 text-sm hover:text-white underline"
        >
          ← Volver al leaderboard
        </Link>
      </div>

      <CompareTable
        players={(playersRes.data || []) as Player[]}
        scores={(scores || []) as Score[]}
        currentAllowance={
          tournament.handicap_allowance ?? DEFAULT_ALLOWANCE
        }
      />
    </div>
  );
}
