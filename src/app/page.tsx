import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#2e026d] to-[#15162c] text-white">
      <div className="container flex flex-col items-center justify-center gap-8 px-4 py-16">
        <h1 className="text-5xl font-extrabold tracking-tight">
          🎲 Bunco Scores 🎲
        </h1>
        <p className="text-xl text-purple-200">
          Track your bunco night in real-time
        </p>
        <div className="flex gap-4">
          <Link
            href="/scores"
            className="rounded-xl bg-purple-600 px-8 py-4 text-xl font-semibold hover:bg-purple-700"
          >
            View Scoreboard
          </Link>
          <Link
            href="/admin"
            className="rounded-xl bg-gray-600 px-8 py-4 text-xl font-semibold hover:bg-gray-700"
          >
            Admin Panel
          </Link>
        </div>
      </div>
    </main>
  );
}
