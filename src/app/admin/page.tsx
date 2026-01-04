"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "~/trpc/react";

type TeamWinner = "A" | "B" | null;

export default function AdminPage() {
  const utils = api.useUtils();
  const [setupMode, setSetupMode] = useState(false);
  const [roundWinners, setRoundWinners] = useState<{
    1: TeamWinner;
    2: TeamWinner;
    3: TeamWinner;
  }>({ 1: null, 2: null, 3: null });

  const { data: players } = api.bunco.getScoreboard.useQuery();
  const { data: tables } = api.bunco.getTableLayout.useQuery();
  const { data: gameState } = api.bunco.getGameState.useQuery();

  const initGame = api.bunco.initializeGame.useMutation({
    onSuccess: () => {
      void utils.bunco.invalidate();
      setSetupMode(false);
    },
  });

  const recordRound = api.bunco.recordRoundResults.useMutation({
    onSuccess: () => {
      void utils.bunco.invalidate();
      setRoundWinners({ 1: null, 2: null, 3: null });
    },
  });

  const resetScores = api.bunco.resetScores.useMutation({
    onSuccess: () => void utils.bunco.invalidate(),
  });

  const updateStats = api.bunco.updatePlayerStats.useMutation({
    onSuccess: () => void utils.bunco.invalidate(),
  });

  const hasPlayers = players && players.length > 0;
  const allWinnersSelected = roundWinners[1] && roundWinners[2] && roundWinners[3];
  const isGameOver = gameState && gameState.currentRound > 6;

  const handleSubmitRound = () => {
    if (allWinnersSelected) {
      recordRound.mutate({
        table1Winner: roundWinners[1]!,
        table2Winner: roundWinners[2]!,
        table3Winner: roundWinners[3]!,
      });
    }
  };

  return (
    <main className="min-h-screen bg-slate-900 p-2 sm:p-4 text-white">
      {/* Header - stacks on mobile */}
      <header className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl sm:text-2xl font-bold">🎲 Bunco Admin</h1>
        <div className="flex flex-wrap gap-2">
          {gameState && (
            <span className="rounded bg-slate-700 px-2 py-1 text-sm sm:px-3 sm:py-2">
              {isGameOver ? "Game Over" : `Round ${gameState.currentRound}/6`}
            </span>
          )}
          <button
            onClick={() => {
              if (confirm("Reset all scores to zero?")) {
                resetScores.mutate();
              }
            }}
            className="rounded bg-red-700 px-2 py-1 text-sm sm:px-3 sm:py-2 hover:bg-red-800"
          >
            Reset
          </button>
          <button
            onClick={() => setSetupMode(true)}
            className="rounded bg-slate-700 px-2 py-1 text-sm sm:px-3 sm:py-2 hover:bg-slate-600"
          >
            New Game
          </button>
        </div>
      </header>

      {setupMode ? (
        <GameSetup
          onSubmit={(playerData) => initGame.mutate(playerData)}
          onCancel={() => setSetupMode(false)}
        />
      ) : hasPlayers ? (
        <div className="space-y-4">
          {/* Round Winner Selection - stacks on mobile */}
          {!isGameOver && (
            <div className="rounded-lg bg-slate-800 p-3 sm:p-4">
              <h2 className="mb-3 text-base sm:text-lg font-semibold">Record Round Winners</h2>
              <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
                {([1, 2, 3] as const).map((tableNum) => {
                  const tablePlayers = tables?.[tableNum] ?? [];
                  const teamA = tablePlayers.filter((p) => p.seatNum === 1 || p.seatNum === 3);
                  const teamB = tablePlayers.filter((p) => p.seatNum === 2 || p.seatNum === 4);

                  return (
                    <div key={tableNum} className="flex-1 rounded bg-slate-700 p-2 sm:p-3">
                      <div className="mb-2 text-center text-sm sm:text-base font-medium">Table {tableNum}</div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => setRoundWinners((w) => ({ ...w, [tableNum]: "A" }))}
                          className={`flex-1 rounded border-2 p-2 text-xs sm:text-sm ${
                            roundWinners[tableNum] === "A"
                              ? "border-white bg-slate-600"
                              : "border-transparent bg-slate-800 hover:bg-slate-600"
                          }`}
                        >
                          <div className="font-medium">
                            {teamA.map((p) => p.name.charAt(0)).join("+")}
                          </div>
                          <div className="text-xs text-slate-400 truncate">
                            {teamA.map((p) => p.name.split(" ")[0]).join(" & ")}
                          </div>
                        </button>
                        <button
                          onClick={() => setRoundWinners((w) => ({ ...w, [tableNum]: "B" }))}
                          className={`flex-1 rounded border-2 p-2 text-xs sm:text-sm ${
                            roundWinners[tableNum] === "B"
                              ? "border-white bg-slate-600"
                              : "border-dashed border-slate-500 bg-slate-800 hover:bg-slate-600"
                          }`}
                        >
                          <div className="font-medium">
                            {teamB.map((p) => p.name.charAt(0)).join("+")}
                          </div>
                          <div className="text-xs text-slate-400 truncate">
                            {teamB.map((p) => p.name.split(" ")[0]).join(" & ")}
                          </div>
                        </button>
                      </div>
                    </div>
                  );
                })}
                <button
                  onClick={handleSubmitRound}
                  disabled={!allWinnersSelected || recordRound.isPending}
                  className={`w-full sm:w-auto rounded px-4 py-3 sm:px-6 sm:py-2 font-semibold ${
                    allWinnersSelected
                      ? "bg-green-600 hover:bg-green-700"
                      : "cursor-not-allowed bg-slate-700 text-slate-500"
                  }`}
                >
                  {recordRound.isPending ? "..." : "Submit & Rotate"}
                </button>
              </div>
            </div>
          )}

          {/* Game Over Banner + Results */}
          {isGameOver && (
            <div className="space-y-4">
              <div className="rounded-lg bg-green-900/50 p-4 text-center">
                <h2 className="text-xl sm:text-2xl font-bold">🎉 Game Complete!</h2>
                <button
                  onClick={() => setSetupMode(true)}
                  className="mt-2 rounded bg-green-600 px-4 py-2 hover:bg-green-700"
                >
                  Start New Game
                </button>
              </div>
              <AwardsDisplay players={players} />
            </div>
          )}

          {/* Player Stats Cards - responsive grid */}
          <div className="rounded-lg bg-slate-800 p-3 sm:p-4">
            <h2 className="mb-3 text-base sm:text-lg font-semibold">Player Stats</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3">
              {[...players].sort((a, b) => a.name.localeCompare(b.name)).map((player) => (
                <PlayerStatCard
                  key={player.id}
                  player={player}
                  onUpdate={(stats) => updateStats.mutate({ playerId: player.id, ...stats })}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center">
          <p className="mb-4 text-lg sm:text-xl text-slate-400">No game set up yet.</p>
          <button
            onClick={() => setSetupMode(true)}
            className="rounded bg-green-600 px-6 py-3 text-lg hover:bg-green-700"
          >
            Set Up New Game
          </button>
        </div>
      )}
    </main>
  );
}

type Player = {
  id: number;
  name: string;
  wins: number;
  losses: number;
  buncos: number;
  babyBuncos: number;
};


function PlayerStatCard({
  player,
  onUpdate,
}: {
  player: Player;
  onUpdate: (stats: { wins: number; losses: number; buncos: number; babyBuncos: number }) => void;
}) {
  const adjust = (field: keyof Pick<Player, "wins" | "losses" | "buncos" | "babyBuncos">, delta: number) => {
    const newVal = Math.max(0, player[field] + delta);
    onUpdate({
      wins: field === "wins" ? newVal : player.wins,
      losses: field === "losses" ? newVal : player.losses,
      buncos: field === "buncos" ? newVal : player.buncos,
      babyBuncos: field === "babyBuncos" ? newVal : player.babyBuncos,
    });
  };

  return (
    <div className="rounded-lg bg-slate-700 p-2 sm:p-3">
      <Link
        href={`/player/${encodeURIComponent(player.name)}`}
        className="mb-2 block truncate text-sm sm:text-base font-medium hover:text-blue-400"
      >
        {player.name} →
      </Link>
      <div className="grid grid-cols-2 gap-1 sm:gap-2 text-xs">
        <StatRow label="W" value={player.wins} onMinus={() => adjust("wins", -1)} onPlus={() => adjust("wins", 1)} />
        <StatRow label="L" value={player.losses} onMinus={() => adjust("losses", -1)} onPlus={() => adjust("losses", 1)} />
        <StatRow label="B" value={player.buncos} onMinus={() => adjust("buncos", -1)} onPlus={() => adjust("buncos", 1)} />
        <StatRow label="BB" value={player.babyBuncos} onMinus={() => adjust("babyBuncos", -1)} onPlus={() => adjust("babyBuncos", 1)} />
      </div>
    </div>
  );
}

function StatRow({
  label,
  value,
  onMinus,
  onPlus,
}: {
  label: string;
  value: number;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <div className="flex items-center justify-between rounded bg-slate-800 px-1 sm:px-2 py-1">
      <span className="text-slate-400">{label}</span>
      <div className="flex items-center gap-0.5 sm:gap-1">
        <button onClick={onMinus} className="rounded px-1.5 py-0.5 hover:bg-slate-600 active:bg-slate-500">−</button>
        <span className="w-4 text-center font-medium">{value}</span>
        <button onClick={onPlus} className="rounded px-1.5 py-0.5 hover:bg-slate-600 active:bg-slate-500">+</button>
      </div>
    </div>
  );
}

function AwardsDisplay({ players }: { players: Player[] }) {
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

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 sm:gap-3">
      {awards.map((award) => (
        <div key={award.title} className="rounded-lg bg-slate-800 p-2 sm:p-3 text-center">
          <div className="text-xl sm:text-2xl">{award.emoji}</div>
          <div className="text-xs text-slate-400 uppercase">{award.title}</div>
          <div className="font-bold text-sm sm:text-base truncate">{award.player?.name ?? "—"}</div>
          <div className="text-xs text-slate-500">{award.stat}</div>
          <div className="font-bold text-green-400 text-sm sm:text-base">{award.prize}</div>
        </div>
      ))}
    </div>
  );
}

function GameSetup({
  onSubmit,
  onCancel,
}: {
  onSubmit: (players: { name: string; tableNum: number; seatNum: number }[]) => void;
  onCancel: () => void;
}) {
  const [names, setNames] = useState<string[]>(Array(12).fill(""));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const players = names.map((name, idx) => ({
      name: name || `Player ${idx + 1}`,
      tableNum: Math.floor(idx / 4) + 1,
      seatNum: (idx % 4) + 1,
    }));
    onSubmit(players);
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-4xl">
      <h2 className="mb-4 text-lg sm:text-xl font-bold">Set Up Players</h2>
      <p className="mb-4 text-xs sm:text-sm text-slate-400">
        Seats 1 & 3 = teammates. Seats 2 & 4 = teammates.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[0, 1, 2].map((tableIdx) => (
          <div key={tableIdx} className="rounded-lg bg-slate-800 p-3 sm:p-4">
            <h3 className="mb-3 font-semibold">Table {tableIdx + 1}</h3>
            <div className="space-y-2">
              {[0, 1, 2, 3].map((seatIdx) => {
                const playerIdx = tableIdx * 4 + seatIdx;
                const isTeamA = seatIdx === 0 || seatIdx === 2;
                return (
                  <div key={seatIdx} className="flex items-center gap-2">
                    <span className={`w-12 sm:w-16 text-xs ${isTeamA ? "text-slate-300" : "text-slate-500"}`}>
                      S{seatIdx + 1} {isTeamA ? "━" : "┄"}
                    </span>
                    <input
                      type="text"
                      placeholder={`Player ${playerIdx + 1}`}
                      value={names[playerIdx]}
                      onChange={(e) => {
                        const newNames = [...names];
                        newNames[playerIdx] = e.target.value;
                        setNames(newNames);
                      }}
                      className="flex-1 rounded bg-slate-700 px-2 sm:px-3 py-2 text-sm sm:text-base text-white placeholder-slate-500"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded bg-slate-700 px-4 py-2 hover:bg-slate-600"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="rounded bg-green-600 px-4 py-2 hover:bg-green-700"
        >
          Start Game
        </button>
      </div>
    </form>
  );
}
