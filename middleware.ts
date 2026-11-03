import { NextResponse, type NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

// Páginas abertas a qualquer visitante.
const PUBLICAS = ["/", "/login", "/cadastro"];
// Páginas de quem ainda não entrou (logado vai direto pro painel).
const SO_VISITANTE = ["/login", "/cadastro"];

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Link público do orçamento para o cliente final.
  if (pathname.startsWith("/p/")) return NextResponse.next();

  // Em HTTPS o Auth.js usa o cookie com prefixo __Secure-; detecta qual existe.
  const secureCookie = request.cookies.has("__Secure-authjs.session-token");
  const token = await getToken({ req: request, secret: process.env.AUTH_SECRET, secureCookie });

  if (PUBLICAS.includes(pathname)) {
    if (token && SO_VISITANTE.includes(pathname)) {
      return NextResponse.redirect(new URL("/painel", request.nextUrl));
    }
    return NextResponse.next();
  }

  if (!token) {
    const login = new URL("/login", request.nextUrl);
    if (pathname !== "/painel") login.searchParams.set("volta", pathname);
    return NextResponse.redirect(login);
  }

  const role = token.role;
  const negar = () => NextResponse.redirect(new URL("/painel?error=forbidden", request.nextUrl));

  if (pathname.startsWith("/configuracoes") && role !== "ADMIN") return negar();
  if ((pathname.startsWith("/orcamentos") || pathname.startsWith("/clientes")) && role === "COMPRADOR") return negar();
  if ((pathname.startsWith("/compras") || pathname.startsWith("/fornecedores")) && role === "VENDEDOR") return negar();

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|icon.svg|.*\\.(?:png|jpg|svg|webp|ico)$).*)"],
};
