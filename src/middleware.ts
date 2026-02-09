import { type NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'

export async function middleware(request: NextRequest) {

    // --- 1. EXCEPCIÓN PÚBLICA (NUEVO) ---
    // Si la ruta es '/pagos' o cualquiera de sus subrutas, permitimos el acceso directo.
    if (request.nextUrl.pathname.startsWith('/pagos')) {
        return NextResponse.next()
    }
    // ------------------------------------

    let response = NextResponse.next({
        request: {
            headers: request.headers,
        },
    })

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() {
                    return request.cookies.getAll()
                },
                setAll(cookiesToSet) {
                    cookiesToSet.forEach(({ name, value, options }) => {
                        request.cookies.set(name, value)
                    })
                    response = NextResponse.next({
                        request,
                    })
                    cookiesToSet.forEach(({ name, value, options }) => {
                        response.cookies.set(name, value, options)
                    })
                },
            },
        }
    )

    // ESTO ES LO IMPORTANTE: Refresca la sesión para que el servidor la vea
    // (Solo se ejecuta si NO estamos en /pagos)
    const { data: { user } } = await supabase.auth.getUser()

    // --- 2. PROTECCIÓN DE RUTAS PRIVADAS (OPCIONAL PERO RECOMENDADO) ---
    // Si quieres que nadie entre al panel admin sin loguearse, puedes descomentar esto:
    /*
    if (!user && !request.nextUrl.pathname.startsWith('/login')) {
         return NextResponse.redirect(new URL('/login', request.url))
    }
    */

    return response
}

export const config = {
    matcher: [
        /*
         * Coincidir con todas las rutas excepto:
         * - _next/static (archivos estáticos)
         * - _next/image (optimización de imágenes)
         * - favicon.ico (icono del navegador)
         * - Imágenes (svg, png, jpg, etc)
         */
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ],
}