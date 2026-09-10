type Item = {
  quantidade: number;
  unidade: string;
  descricao: string;
};

export function PedidoNovoEmail({
  codigo,
  solicitante,
  setor,
  motivo,
  itens,
  url,
}: {
  codigo: string;
  solicitante: string;
  setor: string | null;
  motivo: string;
  itens: Item[];
  url: string | null;
}) {
  return (
    <div style={{ fontFamily: "Arial, sans-serif", color: "#0f172a" }}>
      <h1 style={{ color: "#0f766e" }}>Novo pedido de compra {codigo}</h1>
      <p>
        <strong>{solicitante}</strong>
        {setor ? ` (${setor})` : ""} enviou um pedido pelo formulario.
      </p>
      <p>
        <strong>Motivo:</strong> {motivo}
      </p>
      <ul>
        {itens.map((item, index) => (
          <li key={index}>
            {item.quantidade} {item.unidade} - {item.descricao}
          </li>
        ))}
      </ul>
      {url ? (
        <p>
          <a href={url}>Abrir pedido no sistema</a>
        </p>
      ) : null}
    </div>
  );
}
