type Item = {
  fornecedor: string;
  vencimento: string;
  valor: string;
};

export function BoletoVencendoEmail({ items }: { items: Item[] }) {
  return (
    <div style={{ fontFamily: "Arial, sans-serif", color: "#0f172a" }}>
      <h1 style={{ color: "#2563eb" }}>Alerta de boletos</h1>
      <p>Os seguintes boletos estão vencidos ou vencem em até 3 dias.</p>
      <ul>
        {items.map((item) => (
          <li key={`${item.fornecedor}-${item.vencimento}`}>
            {item.fornecedor} - {item.vencimento} - {item.valor}
          </li>
        ))}
      </ul>
    </div>
  );
}
