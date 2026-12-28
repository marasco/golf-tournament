"use client";

import { playingHandicap } from "@/lib/handicap";
import { Player, Score } from "@/lib/types";
import { useState } from "react";

// Regla vigente: el resultado actual promedia las mejores 20 tarjetas
const CURRENT_BEST = 20;

interface CompareTableProps {
  players: Player[];
  scores: Score[];
  currentAllowance: number;
}

interface Rule {
  pct: number;
  drop: number; // peores tarjetas que se eliminan
  best: number | null; // tope de mejores tarjetas; null = todas
}

function average(cards: Score[], { pct, drop, best }: Rule) {
  const nets = cards
    .map((c) => c.gross_score - playingHandicap(c.handicap, pct))
    .sort((a, b) => a - b);
  // Si tiene tantas tarjetas como las que se eliminan, no se elimina ninguna
  const kept = nets.length > drop ? nets.slice(0, nets.length - drop) : nets;
  const counted = kept.slice(0, best ?? undefined);
  return counted.reduce((sum, n) => sum + n, 0) / counted.length;
}

const selectClass = "rounded-full px-3 py-1.5 text-sm bg-white/95 text-gray-900";
const th = "px-2 md:px-4 py-3 text-center text-xs font-medium uppercase";
const td = "px-2 md:px-4 py-3 text-center text-sm whitespace-nowrap";

export function CompareTable({
  players,
  scores,
  currentAllowance,
}: CompareTableProps) {
  const [pct, setPct] = useState(85);
  const [drop, setDrop] = useState(2);
  const [best, setBest] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState(0);

  const bestLabel = best === null ? "todas" : `mejores ${best}`;
  const columns: { title: string; detail: string; rule: Rule }[] = [
    {
      title: "Actual",
      detail: `${currentAllowance}% · mejores ${CURRENT_BEST}`,
      rule: { pct: currentAllowance, drop: 0, best: CURRENT_BEST },
    },
    { title: "100%", detail: bestLabel, rule: { pct: 100, drop: 0, best } },
    { title: `${pct}%`, detail: bestLabel, rule: { pct, drop: 0, best } },
    {
      title: `${pct}% sin ${drop} peores`,
      detail: bestLabel,
      rule: { pct, drop, best },
    },
  ];

  const rows = players
    .map((player) => ({
      player,
      cards: scores.filter((s) => s.player_id === player.id),
    }))
    .filter((row) => row.cards.length > 0)
    .map((row) => ({
      ...row,
      hcp:
        row.cards.reduce((sum, c) => sum + c.handicap, 0) / row.cards.length,
      averages: columns.map((c) => average(row.cards, c.rule)),
    }));

  // Posición de cada jugador en cada columna
  const positions = columns.map(
    (_, i) =>
      new Map(
        [...rows]
          .sort((a, b) => a.averages[i] - b.averages[i])
          .map((row, index) => [row.player.id, index + 1])
      )
  );

  const sorted = [...rows].sort(
    (a, b) => a.averages[sortBy] - b.averages[sortBy]
  );

  if (rows.length === 0) {
    return (
      <div className="bg-white/95 rounded-lg shadow p-8 text-center text-gray-600">
        Este torneo todavía no tiene scores.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap justify-center gap-2">
        <select
          className={selectClass}
          value={pct}
          onChange={(e) => setPct(Number(e.target.value))}
        >
          {[95, 90, 85, 80, 75, 70].map((v) => (
            <option key={v} value={v}>
              HCP {v}%
            </option>
          ))}
        </select>
        <select
          className={selectClass}
          value={drop}
          onChange={(e) => setDrop(Number(e.target.value))}
        >
          {[0, 1, 2, 3, 4].map((v) => (
            <option key={v} value={v}>
              Eliminar {v} peores
            </option>
          ))}
        </select>
        <select
          className={selectClass}
          value={best ?? "all"}
          onChange={(e) =>
            setBest(e.target.value === "all" ? null : Number(e.target.value))
          }
        >
          <option value="all">Contar todas</option>
          {[5, 10, 15, 20].map((v) => (
            <option key={v} value={v}>
              Contar mejores {v}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white/95 backdrop-blur-sm rounded-lg shadow-lg overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-augusta-green text-white">
            <tr>
              <th className={`${th} text-left`}>Jugador</th>
              <th className={th}>Tarj.</th>
              <th className={th}>HCP prom.</th>
              {columns.map((column, i) => (
                <th key={i} className={th}>
                  <button type="button" onClick={() => setSortBy(i)}>
                    {column.title} {sortBy === i && "↑"}
                    <span className="block font-normal normal-case opacity-80">
                      {column.detail}
                    </span>
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {sorted.map((row) => (
              <tr key={row.player.id}>
                <td className={`${td} text-left font-medium text-gray-900`}>
                  {row.player.name}
                </td>
                <td className={td}>{row.cards.length}</td>
                <td className={td}>{row.hcp.toFixed(1)}</td>
                {row.averages.map((value, i) => {
                  const position = positions[i].get(row.player.id)!;
                  // Puestos ganados (+) o perdidos (-) respecto del actual
                  const change = positions[0].get(row.player.id)! - position;
                  return (
                    <td key={i} className={`${td} ${i === 0 ? "bg-augusta-gold/10" : ""}`}>
                      <span className="font-bold">{position}º</span>{" "}
                      {change !== 0 && (
                        <span className={`text-xs ${change > 0 ? "text-augusta-green" : "text-red-500"}`}>
                          {change > 0 ? `▲${change}` : `▼${-change}`}
                        </span>
                      )}
                      <div className="text-xs text-gray-500">{value.toFixed(2)}</div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-center text-sm text-white drop-shadow">
        Promedio de netos; menor es mejor. Es una simulación: no cambia el
        resultado del torneo.
      </p>
    </div>
  );
}
