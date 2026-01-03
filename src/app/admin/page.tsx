"use client";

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

  const recordBunco = api.bunco.recordBunco.useMutation({
    onSuccess: () => void utils.bunco.invalidate(),
  });

  const recordBabyBunco = api.bunco.recordBabyBunco.useMutation({
    onSuccess: () => void utils.bunco.invalidate(),
  });

  const resetScores = api.bunco.resetScores.useMutation({
    onSuccess: () => void utils.bunco.invalidate(),
  });

  const hasPlayers = players && players.length > 0;
  const allWinnersSelected = roundWinners[1] && roundWinners[2] && roundWinners[3];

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
    <main className="min-h-screen bg-slate-900 p-4 text-white">
      <header className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">🎲 Bunco Admin</h1>
        <div className="flex gap-2">
          {gameState && (
            <span className="rounded bg-slate-700 px-3 py-2">
              Round {gameState.currentRound}
            </span>
          )}
          <button
            onClick={() => {
              if (confirm("Reset all scores to zero?")) {
                resetScores.mutate();
              }
            }}
            className="rounded bg-red-700 px-3 py-2 hover:bg-red-800"
          >
            Reset
          </button>
          <button
            onClick={() => setSetupMode(true)}
            className="rounded bg-slate-700 px-3 py-2 hover:bg-slate-600"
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
          {/* Round Winner Selection */}
          <div className="rounded-lg bg-slate-800 p-4">
            <h2 className="mb-3 text-lg font-semibold">Record Round Winners</h2>
            <div className="flex gap-4">
              {([1, 2, 3] as const).map((tableNum) => {
                const tablePlayers = tables?.[tableNum] ?? [];
                const teamA = tablePlayers.filter((p) => p.seatNum === 1 || p.seatNum === 3);
                const teamB = tablePlayers.filter((p) => p.seatNum === 2 || p.seatNum === 4);

                return (
                  <div key={tableNum} className="flex-1 rounded bg-slate-700 p-3">
                    <div className="mb-2 text-center font-medium">Table {tableNum}</div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setRoundWinners((w) => ({ ...w, [tableNum]: "A" }))}
                        className={`flex-1 rounded border-2 p-2 text-sm ${
                          roundWinners[tableNum] === "A"
                            ? "border-white bg-slate-600"
                            : "border-transparent bg-slate-800 hover:bg-slate-600"
                        }`}
                      >
                        <div className="font-medium">
                          {teamA.map((p) => p.name.charAt(0)).join(" + ")}
                        </div>
                        <div className="text-xs text-slate-400">
                          {teamA.map((p) => p.name.split(" ")[0]).join(" & ")}
                        </div>
                      </button>
                      <button
                        onClick={() => setRoundWinners((w) => ({ ...w, [tableNum]: "B" }))}
                        className={`flex-1 rounded border-2 p-2 text-sm ${
                          roundWinners[tableNum] === "B"
                            ? "border-white bg-slate-600"
                            : "border-dashed border-slate-500 bg-slate-800 hover:bg-slate-600"
                        }`}
                      >
                        <div className="font-medium">
                          {teamB.map((p) => p.name.charAt(0)).join(" + ")}
                        </div>
                        <div className="text-xs text-slate-400">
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
                className={`rounded px-6 py-2 font-semibold ${
                  allWinnersSelected
                    ? "bg-green-600 hover:bg-green-700"
                    : "cursor-not-allowed bg-slate-700 text-slate-500"
                }`}
              >
                {recordRound.isPending ? "..." : "Submit & Rotate"}
              </button>
            </div>
          </div>

          {/* Bunco/Baby Bunco Recording */}
          <div className="rounded-lg bg-slate-800 p-4">
            <h2 className="mb-3 text-lg font-semibold">Record Buncos</h2>
            <div className="grid grid-cols-3 gap-4">
              {([1, 2, 3] as const).map((tableNum) => (
                <div key={tableNum}>
                  <div className="mb-2 text-sm text-slate-400">Table {tableNum}</div>
                  <div className="space-y-2">
                    {tables?.[tableNum]?.map((player) => (
                      <div key={player.id} className="flex items-center gap-2">
                        <span className="flex-1 truncate text-sm">{player.name}</span>
                        <span className="text-xs text-slate-500">
                          B:{player.buncos} BB:{player.babyBuncos}
                        </span>
                        <button
                          onClick={() => recordBunco.mutate({ playerId: player.id })}
                          className="rounded bg-amber-700 px-2 py-1 text-xs hover:bg-amber-600"
                        >
                          +B
                        </button>
                        <button
                          onClick={() => recordBabyBunco.mutate({ playerId: player.id })}
                          className="rounded bg-slate-600 px-2 py-1 text-xs hover:bg-slate-500"
                        >
                          +BB
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center">
          <p className="mb-4 text-xl text-slate-400">No game set up yet.</p>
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
      <h2 className="mb-4 text-xl font-bold">Set Up Players</h2>
      <p className="mb-4 text-sm text-slate-400">
        Seats 1 & 3 start as teammates (solid line). Seats 2 & 4 start as teammates (dashed line).
      </p>
      <div className="grid grid-cols-3 gap-4">
        {[0, 1, 2].map((tableIdx) => (
          <div key={tableIdx} className="rounded-lg bg-slate-800 p-4">
            <h3 className="mb-3 font-semibold">Table {tableIdx + 1}</h3>
            <div className="space-y-2">
              {[0, 1, 2, 3].map((seatIdx) => {
                const playerIdx = tableIdx * 4 + seatIdx;
                const isTeamA = seatIdx === 0 || seatIdx === 2;
                return (
                  <div key={seatIdx} className="flex items-center gap-2">
                    <span className={`w-16 text-xs ${isTeamA ? "text-slate-300" : "text-slate-500"}`}>
                      Seat {seatIdx + 1} {isTeamA ? "━" : "┄"}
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
                      className="flex-1 rounded bg-slate-700 px-3 py-2 text-white placeholder-slate-500"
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
