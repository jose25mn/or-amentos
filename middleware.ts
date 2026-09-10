import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

// Paginas acessiveis sem login (o formulario de pedido e o acompanhamento sao abertos por link).
const PUBLIC_PAGE_PREFIXES = ["/solicitar-pedido", "/acompanhar"];
// APIs que cuidam da propria autenticacao (NextAuth, formulario publico e o cron de alertas com CRON_SECRET).
const PUBLIC_API_PREFIXES = ["/api/auth", "/api/public", "/api/alertas"];

function matchesPrefix(pathname: string, prefixes: string[]) {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function isForbidden(pathname: string, role: unknown) {
  const path = pathname.startsWith("/api/") ? pathname.slice(4) : pathname;

  if (path.startsWith("/configuracoes") && role !== "ADMIN") return true;
  if ((path.startsWith("/orcamentos") || path.startsWith("/clientes")) && role === "COMPRADOR") return true;
  if ((path.startsWith("/compras") || path.startsWith("/fornecedores")) && role === "VENDEDOR") return true;
  return false;
}

export default async function middleware(request: Request & { nextUrl: URL }) {
  const nextUrl = request.nextUrl;
  const pathname = nextUrl.pathname;
  const isApi = pathname.startsWith("/api/");

  if (isApi && matchesPrefix(pathname, PUBLIC_API_PREFIXES)) {
    return NextResponse.next();
  }

  const token = await getToken({
    req: request as never,
    secret: process.env.AUTH_SECRET,
  });

  if (pathname === "/login") {
    return token ? NextResponse.redirect(new URL("/", nextUrl)) : NextResponse.next();
  }

  if (!isApi && matchesPrefix(pathname, PUBLIC_PAGE_PREFIXES)) {
    return NextResponse.next();
  }

  if (!token) {
    return isApi
      ? NextResponse.json({ error: "Nao autenticado" }, { status: 401 })
      : NextResponse.redirect(new URL("/login", nextUrl));
  }

  if (isForbidden(pathname, token.role)) {
    return isApi
      ? NextResponse.json({ error: "Sem permissao" }, { status: 403 })
      : NextResponse.redirect(new URL("/?error=forbidden", nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
