"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import type { CorrectionKind } from "@/types/models";

export function CorrectionControls({
  skillId,
  skillName,
  canRemove,
  onCorrect,
}: {
  skillId: string;
  skillName: string;
  canRemove: boolean;
  onCorrect: (kind: CorrectionKind, note: string) => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  return (
    <div className="mt-3 flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          className="px-3 py-2 text-sm"
          onClick={() => {
            setConfirming(true);
            setError("");
          }}
        >
          I already know this
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="px-3 py-2 text-sm"
          onClick={() => onCorrect("mark_in_progress", "")}
        >
          Mark as in progress
        </Button>
        {canRemove ? (
          <Button
            type="button"
            variant="ghost"
            className="px-3 py-2 text-sm"
            onClick={() => onCorrect("remove_extraction", "")}
          >
            Remove wrong extraction
          </Button>
        ) : null}
      </div>

      {confirming ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!note.trim()) {
              setError("Add evidence or a note before confirming.");
              return;
            }
            onCorrect("confirm_known", note);
            setNote("");
            setConfirming(false);
            setError("");
          }}
        >
          <label className="text-sm font-bold" htmlFor={`confirm-${skillId}`}>
            Evidence or note for {skillName}
          </label>
          <textarea
            id={`confirm-${skillId}`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            className="lu-field min-h-20 text-sm"
          />
          {error ? <p className="text-sm text-alert">{error}</p> : null}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" className="px-3 py-2 text-sm">
              Save confirmation
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="px-3 py-2 text-sm"
              onClick={() => {
                setConfirming(false);
                setError("");
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
