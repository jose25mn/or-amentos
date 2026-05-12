import { executarAlertas } from "../../lib/alertas";

export default async function handler() {
  const resumo = await executarAlertas();

  return new Response(JSON.stringify(resumo), {
    status: 200,
    headers: {
      "content-type": "application/json",
    },
  });
}

export const config = {
  schedule: "0 8 * * *",
};
