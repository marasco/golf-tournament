import { playingHandicap } from "@/lib/handicap";
import { Player, Score } from "@/lib/types";

interface EventTableProps {
  players: Player[];
  scores: Score[];
  allowance: number;
}

const th = "px-2 md:px-4 py-3 text-center text-xs font-medium uppercase tracking-wider";
const td = "px-2 md:px-4 py-3 text-center text-sm";

export function EventTable({ players, scores, allowance }: EventTableProps) {
  const reduced = allowance !== 100;

  const rows = scores
    .map((score) => {
      const applied = playingHandicap(score.handicap, allowance);
      return {
        ...score,
        name: players.find((p) => p.id === score.player_id)?.name ?? "—",
        applied,
        net: score.gross_score - applied,
        netFull: score.gross_score - score.handicap,
      };
    })
    .sort((a, b) => a.net - b.net || a.name.localeCompare(b.name, "es"));

  if (rows.length === 0) {
    return (
      <div className="bg-white/95 rounded-lg shadow p-8 text-center text-gray-600">
        No hay scores cargados para esta fecha.
      </div>
    );
  }

  return (
    <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200">
        <thead className="bg-augusta-green text-white">
          <tr>
            <th className={th}>Pos</th>
            <th className={`${th} text-left`}>Jugador</th>
            <th className={th}>Bruto</th>
            <th className={th}>HCP</th>
            {reduced && <th className={th}>HCP {allowance}%</th>}
            {reduced && <th className={th}>Neto 100%</th>}
            <th className={th}>Neto {allowance}%</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {rows.map((row, index) => (
            <tr key={row.id} className={index < 3 ? "bg-augusta-gold/10" : ""}>
              <td className={`${td} font-medium`}>{index + 1}</td>
              <td className={`${td} text-left font-medium text-gray-900`}>{row.name}</td>
              <td className={td}>{row.gross_score}</td>
              <td className={td}>{row.handicap}</td>
              {reduced && <td className={td}>{row.applied}</td>}
              {reduced && <td className={`${td} text-gray-500`}>{row.netFull}</td>}
              <td className={`${td} font-bold text-augusta-green`}>{row.net}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
