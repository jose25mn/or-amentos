type Item = {
  cliente: string;
  expiracao: string;
  valor: string;
};

export function GarantiaExpirandoEmail({ items }: { items: Item[] }) {
  return (
    <div style={{ fontFamily: "Arial, sans-serif", color: "#0f172a" }}>
      <h1 style={{ color: "#f59e0b" }}>Garantias expirando</h1>
      <p>Há orçamentos aprovados com garantia terminando nos próximos 30 dias.</p>
      <ul>
        {items.map((item) => (
          <li key={`${item.cliente}-${item.expiracao}`}>
            {item.cliente} - expira em {item.expiracao} - {item.valor}
          </li>
        ))}
      </ul>
    </div>
  );
}
