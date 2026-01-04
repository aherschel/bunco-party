import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";

export const buncoRouter = createTRPCRouter({
  // Get all players with their scores, ordered by wins
  getScoreboard: publicProcedure.query(async ({ ctx }) => {
    return ctx.db.player.findMany({
      orderBy: { wins: "desc" },
    });
  }),

  // Get players grouped by table for layout display
  getTableLayout: publicProcedure.query(async ({ ctx }) => {
    const players = await ctx.db.player.findMany({
      orderBy: [{ tableNum: "asc" }, { seatNum: "asc" }],
    });

    // Group by table
    const tables: Record<number, typeof players> = { 1: [], 2: [], 3: [] };
    for (const player of players) {
      tables[player.tableNum]?.push(player);
    }
    return tables;
  }),

  // Get current game state
  getGameState: publicProcedure.query(async ({ ctx }) => {
    return ctx.db.gameState.findFirst({
      where: { isActive: true },
    });
  }),

  // Initialize game with 12 players
  initializeGame: publicProcedure
    .input(
      z.array(
        z.object({
          name: z.string().min(1),
          tableNum: z.number().min(1).max(3),
          seatNum: z.number().min(1).max(4),
        }),
      ),
    )
    .mutation(async ({ ctx, input }) => {
      await ctx.db.player.deleteMany();
      await ctx.db.gameState.deleteMany();
      await ctx.db.player.createMany({ data: input });
      await ctx.db.gameState.create({
        data: { currentRound: 1, isActive: true },
      });
      return { success: true };
    }),

  // Record team wins for all tables and rotate players
  // winningTeams: { 1: "A" | "B", 2: "A" | "B", 3: "A" | "B" }
  // Team A = seats 1 & 3 (across from each other)
  // Team B = seats 2 & 4 (across from each other)
  recordRoundResults: publicProcedure
    .input(
      z.object({
        table1Winner: z.enum(["A", "B"]),
        table2Winner: z.enum(["A", "B"]),
        table3Winner: z.enum(["A", "B"]),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const players = await ctx.db.player.findMany();
      
      // Helper to get player at specific table/seat
      const getPlayer = (table: number, seat: number) =>
        players.find((p) => p.tableNum === table && p.seatNum === seat)!;

      // Record wins/losses for each table
      const winners: number[] = [];
      const losers: number[] = [];

      for (const [tableStr, winner] of Object.entries({
        "1": input.table1Winner,
        "2": input.table2Winner,
        "3": input.table3Winner,
      })) {
        const table = parseInt(tableStr);
        const teamASeats = [1, 3];
        const teamBSeats = [2, 4];
        const winningSeats = winner === "A" ? teamASeats : teamBSeats;
        const losingSeats = winner === "A" ? teamBSeats : teamASeats;

        for (const seat of winningSeats) {
          winners.push(getPlayer(table, seat).id);
        }
        for (const seat of losingSeats) {
          losers.push(getPlayer(table, seat).id);
        }
      }

      // Update wins/losses
      await ctx.db.player.updateMany({
        where: { id: { in: winners } },
        data: { wins: { increment: 1 } },
      });
      await ctx.db.player.updateMany({
        where: { id: { in: losers } },
        data: { losses: { increment: 1 } },
      });

      // Rotation: "Losers Linger"
      // Table 1 (Head): Winners stay, losers go to Table 3
      // Table 2 (Middle): Winners go to Table 1, losers stay
      // Table 3 (End): Winners go to Table 2, losers stay

      // Get winning/losing seats for each table
      const t1WinSeats = input.table1Winner === "A" ? [1, 3] : [2, 4];
      const t1LoseSeats = input.table1Winner === "A" ? [2, 4] : [1, 3];
      const t2WinSeats = input.table2Winner === "A" ? [1, 3] : [2, 4];
      const t2LoseSeats = input.table2Winner === "A" ? [2, 4] : [1, 3];
      const t3WinSeats = input.table3Winner === "A" ? [1, 3] : [2, 4];
      const t3LoseSeats = input.table3Winner === "A" ? [2, 4] : [1, 3];

      // Collect players for rotation
      const t1Winners = t1WinSeats.map((s) => getPlayer(1, s));
      const t1Losers = t1LoseSeats.map((s) => getPlayer(1, s));
      const t2Winners = t2WinSeats.map((s) => getPlayer(2, s));
      const t2Losers = t2LoseSeats.map((s) => getPlayer(2, s));
      const t3Winners = t3WinSeats.map((s) => getPlayer(3, s));
      const t3Losers = t3LoseSeats.map((s) => getPlayer(3, s));

      // Build new positions map: playerId -> { tableNum, seatNum }
      const newPositions: { id: number; tableNum: number; seatNum: number }[] = [
        // Table 1: T1 winners stay (become opponents: seats 1,2), T2 winners come up (seats 3,4)
        { id: t1Winners[0]!.id, tableNum: 1, seatNum: 1 },
        { id: t1Winners[1]!.id, tableNum: 1, seatNum: 2 },
        { id: t2Winners[0]!.id, tableNum: 1, seatNum: 3 },
        { id: t2Winners[1]!.id, tableNum: 1, seatNum: 4 },
        // Table 2: T2 losers stay (become opponents: seats 1,2), T3 winners come up (seats 3,4)
        { id: t2Losers[0]!.id, tableNum: 2, seatNum: 1 },
        { id: t2Losers[1]!.id, tableNum: 2, seatNum: 2 },
        { id: t3Winners[0]!.id, tableNum: 2, seatNum: 3 },
        { id: t3Winners[1]!.id, tableNum: 2, seatNum: 4 },
        // Table 3: T3 losers stay (become opponents: seats 1,2), T1 losers come down (seats 3,4)
        { id: t3Losers[0]!.id, tableNum: 3, seatNum: 1 },
        { id: t3Losers[1]!.id, tableNum: 3, seatNum: 2 },
        { id: t1Losers[0]!.id, tableNum: 3, seatNum: 3 },
        { id: t1Losers[1]!.id, tableNum: 3, seatNum: 4 },
      ];

      // Use transaction: first move all to temp positions, then to final
      await ctx.db.$transaction(async (tx) => {
        // Move all players to unique temp positions (table 0)
        for (let i = 0; i < newPositions.length; i++) {
          await tx.player.update({
            where: { id: newPositions[i]!.id },
            data: { tableNum: 0, seatNum: i + 1 },
          });
        }
        // Now move to final positions
        for (const pos of newPositions) {
          await tx.player.update({
            where: { id: pos.id },
            data: { tableNum: pos.tableNum, seatNum: pos.seatNum },
          });
        }
      });

      // Advance round
      await ctx.db.gameState.updateMany({
        where: { isActive: true },
        data: { currentRound: { increment: 1 } },
      });

      return { success: true };
    }),

  // Record a bunco for a player
  recordBunco: publicProcedure
    .input(z.object({ playerId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.player.update({
        where: { id: input.playerId },
        data: { buncos: { increment: 1 } },
      });
    }),

  // Record a baby bunco
  recordBabyBunco: publicProcedure
    .input(z.object({ playerId: z.number() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.player.update({
        where: { id: input.playerId },
        data: { babyBuncos: { increment: 1 } },
      });
    }),

  // Get a single player by name
  getPlayerByName: publicProcedure
    .input(z.object({ name: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.player.findFirst({
        where: { name: input.name },
      });
    }),

  // Update player stats (for corrections)
  updatePlayerStats: publicProcedure
    .input(
      z.object({
        playerId: z.number(),
        wins: z.number().min(0),
        losses: z.number().min(0),
        buncos: z.number().min(0),
        babyBuncos: z.number().min(0),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { playerId, ...data } = input;
      return ctx.db.player.update({
        where: { id: playerId },
        data,
      });
    }),

  // Reset all scores and positions
  resetScores: publicProcedure.mutation(async ({ ctx }) => {
    await ctx.db.player.updateMany({
      data: { wins: 0, losses: 0, buncos: 0, babyBuncos: 0 },
    });
    await ctx.db.gameState.updateMany({
      where: { isActive: true },
      data: { currentRound: 1 },
    });
    return { success: true };
  }),
});
