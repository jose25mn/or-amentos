"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";

export function DeleteButton({
  endpoint,
  label,
  redirectTo,
}: {
  endpoint: string;
  label: string;
  redirectTo: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function onDelete() {
    const response = await fetch(endpoint, { method: "DELETE" });
    if (!response.ok) {
      toast.error(`Não foi possível excluir ${label.toLowerCase()}.`);
      return;
    }
    toast.success(`${label} excluído${label.endsWith("a") ? "a" : ""}.`);
    router.push(redirectTo);
    router.refresh();
  }

  return (
    <>
      <Button variant="destructive" type="button" onClick={() => setOpen(true)}>
        Excluir {label.toLowerCase()}
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Excluir ${label.toLowerCase()}`}
        description="Esta ação não pode ser desfeita."
        onConfirm={() => void onDelete()}
      />
    </>
  );
}
