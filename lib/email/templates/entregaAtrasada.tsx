type Item = {
  fornecedor: string;
  prazoEntrega: string;
  valor: string;
};

export function EntregaAtrasadaEmail({ items }: { items: Item[] }) {
  return (
    <div style={{ fontFamily: "Arial, sans-serif", color: "#0f172a" }}>
      <h1 style={{ color: "#dc2626" }}>Entregas atrasadas</h1>
      <p>Foram encontradas compras pendentes com prazo de entrega expirado.</p>
      <ul>
        {items.map((item) => (
          <li key={`${item.fornecedor}-${item.prazoEntrega}`}>
            {item.fornecedor} - prazo {item.prazoEntrega} - {item.valor}
          </li>
        ))}
      </ul>
    </div>
  );
}
