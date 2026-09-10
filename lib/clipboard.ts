// navigator.clipboard so existe em HTTPS/localhost. O servidor roda em http puro,
// entao cai para o metodo antigo (textarea + execCommand) quando necessario.
export async function copiarTexto(texto: string) {
  if (typeof window === "undefined") return false;
  if (window.isSecureContext && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(texto);
      return true;
    } catch {
      // segue para o fallback
    }
  }
  try {
    const campo = document.createElement("textarea");
    campo.value = texto;
    campo.setAttribute("readonly", "");
    campo.style.position = "fixed";
    campo.style.top = "-1000px";
    document.body.appendChild(campo);
    campo.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(campo);
    return ok;
  } catch {
    return false;
  }
}
