"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { api } from "~/trpc/react";

export default function PlayerPage() {
  const params = useParams();
  const playerName = decodeURIComponent(params.name as string);

  const utils = api.useUtils();

  const { data: player, isLoading } = api.bunco.getPlayerByName.useQuery(
    { name: playerName },
    { refetchInterval: 15000 }
  );

  const { data: gameState } = api.bunco.getGameState.useQuery();

  const updateStats = api.bunco.updatePlayerStats.useMutation({
    onSuccess: () => void utils.bunco.invalidate(),
  });

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-900 text-white">
        <p>Loading...</p>
      </main>
    );
  }

  if (!player) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-slate-900 text-white">
        <h1 className="text-2xl font-bold">Player not found</h1>
        <p className="mt-2 text-slate-400">&ldquo;{playerName}&rdquo; is not in the current game.</p>
        <Link href="/scores" className="mt-4 text-blue-400 hover:underline">
          ← Back to Scores
        </Link>
      </main>
    );
  }

  const adjust = (field: "wins" | "losses" | "buncos" | "babyBuncos", delta: number) => {
    const newVal = Math.max(0, player[field] + delta);
    updateStats.mutate({
      playerId: player.id,
      wins: field === "wins" ? newVal : player.wins,
      losses: field === "losses" ? newVal : player.losses,
      buncos: field === "buncos" ? newVal : player.buncos,
      babyBuncos: field === "babyBuncos" ? newVal : player.babyBuncos,
    });
  };

  return (
    <main className="min-h-screen bg-slate-900 p-6 text-white">
      <Link href="/scores" className="text-slate-400 hover:text-white">
        ← Back to Scores
      </Link>

      <div className="mx-auto mt-8 max-w-md">
        <div className="rounded-xl bg-slate-800 p-6 text-center">
          <div className="text-6xl mb-4">🎲</div>
          <h1 className="text-3xl font-bold">{player.name}</h1>
          {gameState && (
            <p className="mt-1 text-slate-400">
              Table {player.tableNum} • Seat {player.seatNum}
            </p>
          )}
        </div>

        {/* Stats */}
        <div className="mt-6 grid grid-cols-2 gap-4">
          <StatCard
            label="Wins"
            value={player.wins}
            color="text-green-400"
            onMinus={() => adjust("wins", -1)}
            onPlus={() => adjust("wins", 1)}
          />
          <StatCard
            label="Losses"
            value={player.losses}
            color="text-red-400"
            onMinus={() => adjust("losses", -1)}
            onPlus={() => adjust("losses", 1)}
          />
          <StatCard
            label="Buncos"
            value={player.buncos}
            color="text-amber-400"
            onMinus={() => adjust("buncos", -1)}
            onPlus={() => adjust("buncos", 1)}
          />
          <StatCard
            label="Baby Buncos"
            value={player.babyBuncos}
            color="text-pink-400"
            onMinus={() => adjust("babyBuncos", -1)}
            onPlus={() => adjust("babyBuncos", 1)}
          />
        </div>

        {/* Quick Actions */}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            onClick={() => adjust("wins", 1)}
            className="rounded-lg bg-green-600 py-4 text-lg font-semibold hover:bg-green-700"
          >
            + Win
          </button>
          <button
            onClick={() => adjust("losses", 1)}
            className="rounded-lg bg-red-600 py-4 text-lg font-semibold hover:bg-red-700"
          >
            + Loss
          </button>
          <button
            onClick={() => adjust("buncos", 1)}
            className="rounded-lg bg-amber-600 py-4 text-lg font-semibold hover:bg-amber-700"
          >
            + Bunco
          </button>
          <button
            onClick={() => adjust("babyBuncos", 1)}
            className="rounded-lg bg-pink-600 py-4 text-lg font-semibold hover:bg-pink-700"
          >
            + Baby Bunco
          </button>
        </div>
      </div>
    </main>
  );
}

function StatCard({
  label,
  value,
  color,
  onMinus,
  onPlus,
}: {
  label: string;
  value: number;
  color: string;
  onMinus: () => void;
  onPlus: () => void;
}) {
  return (
    <div className="rounded-lg bg-slate-800 p-4 text-center">
      <div className="text-sm text-slate-400">{label}</div>
      <div className={`text-4xl font-bold ${color}`}>{value}</div>
      <div className="mt-2 flex justify-center gap-2">
        <button
          onClick={onMinus}
          className="rounded bg-slate-700 px-4 py-1 hover:bg-slate-600"
        >
          −
        </button>
        <button
          onClick={onPlus}
          className="rounded bg-slate-700 px-4 py-1 hover:bg-slate-600"
        >
          +
        </button>
      </div>
    </div>
  );
}
