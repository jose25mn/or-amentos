export function PedidoStatusEmail({
  codigo,
  solicitante,
  status,
  descricao,
  comentario,
  url,
}: {
  codigo: string;
  solicitante: string;
  status: string;
  descricao: string;
  comentario: string | null;
  url: string | null;
}) {
  return (
    <div style={{ fontFamily: "Arial, sans-serif", color: "#0f172a" }}>
      <h1 style={{ color: "#0f766e" }}>Pedido {codigo}: {status}</h1>
      <p>Ola, {solicitante}.</p>
      <p>{descricao}.</p>
      {comentario ? (
        <p style={{ padding: "12px", background: "#f1f5f9", borderRadius: "8px" }}>
          <strong>Comentario do responsavel:</strong> {comentario}
        </p>
      ) : null}
      {url ? (
        <p>
          <a href={url}>Acompanhar o pedido</a>
        </p>
      ) : null}
    </div>
  );
}
