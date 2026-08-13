import { NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";

const PUBLIC_ROUTES = ["/login", "/solicitar-pedido"];

export default async function middleware(request: Request & { nextUrl: URL }) {
  const nextUrl = request.nextUrl;
  const pathname = nextUrl.pathname;
  const token = await getToken({
    req: request as never,
    secret: process.env.AUTH_SECRET,
  });

  if (PUBLIC_ROUTES.includes(pathname)) {
    if (token) {
      return NextResponse.redirect(new URL("/", nextUrl));
    }
    return NextResponse.next();
  }

  if (!token) {
    return NextResponse.redirect(new URL("/login", nextUrl));
  }

  const role = token.role;

  if (pathname.startsWith("/configuracoes") && role !== "ADMIN") {
    return NextResponse.redirect(new URL("/?error=forbidden", nextUrl));
  }

  if ((pathname.startsWith("/orcamentos") || pathname.startsWith("/clientes")) && role === "COMPRADOR") {
    return NextResponse.redirect(new URL("/?error=forbidden", nextUrl));
  }

  if ((pathname.startsWith("/compras") || pathname.startsWith("/fornecedores")) && role === "VENDEDOR") {
    return NextResponse.redirect(new URL("/?error=forbidden", nextUrl));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
