"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Card } from "@/components/ui";
import { deletePlanData } from "@/lib/session/planSession";

export function DeleteDataCard() {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    setBusy(true);
    setError(null);
    const problem = await deletePlanData();
    if (problem) {
      setError(problem);
      setBusy(false);
      return;
    }
    router.push("/");
  }

  return (
    <Card>
      <h3 className="text-lg font-extrabold">Your data</h3>
      <p className="mt-2 text-sm text-muted">
        Your plan, progress, and any PDFs you uploaded are saved privately so you can come
        back to them. Deleting removes all of it.
      </p>
      {error ? (
        <p role="alert" className="mt-3 text-sm font-bold text-wine">
          {error}
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-2">
        {confirming ? (
          <>
            <Button type="button" onClick={() => void remove()} disabled={busy}>
              {busy ? "Deleting..." : "Yes, delete everything"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setConfirming(false)}
              disabled={busy}
            >
              Cancel
            </Button>
          </>
        ) : (
          <Button type="button" variant="secondary" onClick={() => setConfirming(true)}>
            Delete my data
          </Button>
        )}
      </div>
    </Card>
  );
}
