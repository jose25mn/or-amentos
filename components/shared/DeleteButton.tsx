"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { erroDaResposta } from "@/lib/utils";

export function DeleteButton({
  endpoint,
  label,
  redirectTo,
  description = "Essa ação não pode ser desfeita.",
}: {
  endpoint: string;
  label: string;
  redirectTo: string;
  description?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function onDelete() {
    const response = await fetch(endpoint, { method: "DELETE" });
    if (!response.ok) {
      toast.error(await erroDaResposta(response, `Não foi possível excluir.`));
      setOpen(false);
      return;
    }
    toast.success("Excluído.");
    router.push(redirectTo);
    router.refresh();
  }

  return (
    <>
      <Button variant="ghost" className="text-[var(--destructive)]" onClick={() => setOpen(true)}>
        <Trash2 /> Excluir
      </Button>
      <ConfirmDialog
        open={open}
        onClose={() => setOpen(false)}
        title={`Excluir ${label.toLowerCase()}?`}
        description={description}
        onConfirm={() => void onDelete()}
      />
    </>
  );
}
