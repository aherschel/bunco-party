"use client";

import Link from "next/link";
import { api } from "~/trpc/react";

export default function ScoresPage() {
  const { data: scoreboard } = api.bunco.getScoreboard.useQuery(undefined, {
    refetchInterval: 15000,
  });

  const { data: tables } = api.bunco.getTableLayout.useQuery(undefined, {
    refetchInterval: 15000,
  });

  const { data: gameState } = api.bunco.getGameState.useQuery(undefined, {
    refetchInterval: 15000,
  });

  const isGameOver = gameState && gameState.currentRound > 6;

  return (
    <main className="min-h-screen bg-slate-900 p-6 text-white">
      <header className="mb-4 text-center">
        <h1 className="text-4xl font-bold">🎲 Bunco Night</h1>
        {gameState && (
          <p className="mt-1 text-lg text-slate-400">
            {isGameOver ? "Game Over!" : `Round ${gameState.currentRound} of 6`}
          </p>
        )}
      </header>

      {isGameOver && scoreboard ? (
        <GameOverDisplay players={scoreboard} />
      ) : (
        <div className="flex gap-8">
          {/* Left: Tables + Awards */}
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map((tableNum) => (
              <TableDisplay
                key={tableNum}
                tableNum={tableNum}
                players={tables?.[tableNum] ?? []}
              />
            ))}
            
            {/* Awards */}
            {scoreboard && scoreboard.length > 0 && (
              <AwardsDisplay players={scoreboard} compact />
            )}
          </div>

          {/* Right: Standings */}
          <div className="flex-1">
            <table className="w-full text-lg">
              <thead>
                <tr className="border-b-2 border-slate-700 text-left text-slate-400">
                  <th className="pb-2 pr-4">#</th>
                  <th className="pb-2 pr-4">Player</th>
                  <th className="pb-2 pr-4 text-right">Wins</th>
                  <th className="pb-2 pr-4 text-right">Buncos</th>
                  <th className="pb-2 text-right">Baby</th>
                </tr>
              </thead>
              <tbody>
                {scoreboard?.map((player, idx) => (
                  <tr
                    key={player.id}
                    className="border-b border-slate-800"
                  >
                    <td className="py-2 pr-4 text-xl font-bold text-slate-500">
                      {idx + 1}
                    </td>
                    <td className="py-2 pr-4 font-medium">
                      {idx < 3 && <span className="mr-2">{["🥇", "🥈", "🥉"][idx]}</span>}
                      <Link
                        href={`/player/${encodeURIComponent(player.name)}`}
                        className="hover:text-blue-400"
                      >
                        {player.name}
                      </Link>
                    </td>
                    <td className="py-2 pr-4 text-right text-2xl font-bold">
                      {player.wins}
                    </td>
                    <td className="py-2 pr-4 text-right text-xl text-slate-300">
                      {player.buncos}
                    </td>
                    <td className="py-2 text-right text-xl text-slate-400">
                      {player.babyBuncos}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}

type Player = {
  id: number;
  name: string;
  tableNum: number;
  seatNum: number;
  wins: number;
  losses: number;
  buncos: number;
  babyBuncos: number;
};

function GameOverDisplay({ players }: { players: Player[] }) {
  return (
    <div className="flex gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Left: Big Prize Cards */}
      <div className="flex-1">
        <AwardsDisplay players={players} compact={false} />
      </div>

      {/* Right: Final Standings */}
      <div className="w-[400px]">
        <h2 className="mb-4 text-xl font-semibold text-slate-400">Final Standings</h2>
        <table className="w-full text-lg">
          <thead>
            <tr className="border-b-2 border-slate-700 text-left text-slate-400">
              <th className="pb-2 pr-4">#</th>
              <th className="pb-2 pr-4">Player</th>
              <th className="pb-2 pr-4 text-right">W</th>
              <th className="pb-2 pr-4 text-right">B</th>
              <th className="pb-2 text-right">BB</th>
            </tr>
          </thead>
          <tbody>
            {players.map((player, idx) => (
              <tr key={player.id} className="border-b border-slate-800">
                <td className="py-1 pr-4 font-bold text-slate-500">{idx + 1}</td>
                <td className="py-1 pr-4">{player.name}</td>
                <td className="py-1 pr-4 text-right font-bold">{player.wins}</td>
                <td className="py-1 pr-4 text-right text-slate-300">{player.buncos}</td>
                <td className="py-1 text-right text-slate-400">{player.babyBuncos}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AwardsDisplay({ players, compact }: { players: Player[]; compact: boolean }) {
  const byWins = [...players].sort((a, b) => b.wins - a.wins);
  const byFewestWins = [...players].sort((a, b) => a.wins - b.wins);
  const byBuncos = [...players].sort((a, b) => b.buncos - a.buncos);
  const byBabyBuncos = [...players].sort((a, b) => b.babyBuncos - a.babyBuncos);

  const awards = [
    { title: "Winner", emoji: "🏆", player: byWins[0], stat: `${byWins[0]?.wins ?? 0} wins`, prize: "$40" },
    { title: "Runner-Up", emoji: "🥈", player: byWins[1], stat: `${byWins[1]?.wins ?? 0} wins`, prize: "$30" },
    { title: "Biggest Loser", emoji: "😅", player: byFewestWins[0], stat: `${byFewestWins[0]?.wins ?? 0} wins`, prize: "$20" },
    { title: "Most Buncos", emoji: "🎲", player: byBuncos[0], stat: `${byBuncos[0]?.buncos ?? 0} buncos`, prize: "$20" },
    { title: "Most Baby Buncos", emoji: "👶", player: byBabyBuncos[0], stat: `${byBabyBuncos[0]?.babyBuncos ?? 0} baby`, prize: "$10" },
  ];

  if (compact) {
    return (
      <div className="flex gap-2">
        {awards.map((award) => (
          <div key={award.title} className="flex-1 rounded-lg bg-slate-800 p-3 text-center">
            <div className="text-2xl">{award.emoji}</div>
            <div className="text-xs text-slate-400">{award.title}</div>
            <div className="truncate font-medium">{award.player?.name.split(" ")[0] ?? "—"}</div>
            <div className="text-xs text-slate-500">{award.stat}</div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 gap-4">
      {awards.map((award, idx) => (
        <div
          key={award.title}
          className={`rounded-xl bg-slate-800 p-6 text-center ${idx === 0 ? "col-span-2" : ""}`}
          style={{ animationDelay: `${idx * 150}ms` }}
        >
          <div className={idx === 0 ? "text-6xl mb-2" : "text-4xl mb-1"}>{award.emoji}</div>
          <div className="text-slate-400 uppercase tracking-wide text-sm">{award.title}</div>
          <div className={`font-bold ${idx === 0 ? "text-4xl mt-2" : "text-2xl mt-1"}`}>
            {award.player?.name ?? "—"}
          </div>
          <div className="text-slate-500 mt-1">{award.stat}</div>
          <div className={`font-bold text-green-400 mt-2 ${idx === 0 ? "text-3xl" : "text-xl"}`}>
            {award.prize}
          </div>
        </div>
      ))}
    </div>
  );
}

function TableDisplay({ tableNum, players }: { tableNum: number; players: Player[] }) {
  const getPlayer = (seatNum: number) =>
    players.find((p) => p.seatNum === seatNum) ?? null;

  const seat1 = getPlayer(1);
  const seat2 = getPlayer(2);
  const seat3 = getPlayer(3);
  const seat4 = getPlayer(4);

  return (
    <div className="flex items-center gap-6 rounded-lg bg-slate-800 p-4">
      <div className="text-lg font-bold text-slate-400">Table {tableNum}</div>

      <div className="relative h-36 w-36">
        <div className="absolute inset-6 rounded-full bg-amber-900/50 border-4 border-amber-800/60" />
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100">
          <line x1="50" y1="12" x2="50" y2="88" stroke="white" strokeWidth="1.5" />
          <line x1="12" y1="50" x2="88" y2="50" stroke="white" strokeWidth="1.5" strokeDasharray="4,3" />
        </svg>
        <div className="absolute left-1/2 top-0 -translate-x-1/2">
          <SeatCircle player={seat1} teamStyle="solid" />
        </div>
        <div className="absolute right-0 top-1/2 -translate-y-1/2">
          <SeatCircle player={seat2} teamStyle="dashed" />
        </div>
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2">
          <SeatCircle player={seat3} teamStyle="solid" />
        </div>
        <div className="absolute left-0 top-1/2 -translate-y-1/2">
          <SeatCircle player={seat4} teamStyle="dashed" />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex gap-2">
          <PlayerCard player={seat1} teamStyle="solid" />
          <PlayerCard player={seat3} teamStyle="solid" />
        </div>
        <div className="text-slate-600">vs</div>
        <div className="flex gap-2">
          <PlayerCard player={seat2} teamStyle="dashed" />
          <PlayerCard player={seat4} teamStyle="dashed" />
        </div>
      </div>
    </div>
  );
}

function SeatCircle({ player, teamStyle }: { player: Player | null; teamStyle: "solid" | "dashed" }) {
  const borderClass = teamStyle === "solid"
    ? "border-2 border-white"
    : "border-2 border-dashed border-white/60";

  return (
    <div className={`flex h-10 w-10 items-center justify-center rounded-full bg-slate-700 text-xs font-medium ${borderClass}`}>
      {player ? player.name.slice(0, 2).toUpperCase() : "—"}
    </div>
  );
}

function PlayerCard({ player, teamStyle }: { player: Player | null; teamStyle: "solid" | "dashed" }) {
  const borderClass = teamStyle === "solid"
    ? "border-2 border-white"
    : "border-2 border-dashed border-white/60";

  return (
    <div className={`w-28 rounded-lg bg-slate-700 p-2 text-center ${borderClass}`}>
      {player ? (
        <>
          <div className="truncate font-medium">{player.name}</div>
          <div className="text-sm text-slate-400">{player.wins}W</div>
        </>
      ) : (
        <div className="text-slate-500">—</div>
      )}
    </div>
  );
}
