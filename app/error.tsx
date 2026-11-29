"use client";

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-2xl font-bold">This page could not load</h1>
      <p role="alert" className="my-4">Try again, or return to the tools directory.</p>
      <button type="button" onClick={retry} className="mr-4 rounded border px-4 py-2">Try again</button>
      <a href="/" className="underline">All tools</a>
    </main>
  );
}
