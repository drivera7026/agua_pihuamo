'use client'

import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { Loader2 } from 'lucide-react'

export default function AuthGuard({ children }: { children: React.ReactNode }) {
    const router = useRouter()
    const pathname = usePathname()
    const [authorized, setAuthorized] = useState(false)

    useEffect(() => {
        const checkUser = async () => {
            const { data: { session } } = await supabase.auth.getSession()

            if (!session) {
                if (pathname !== '/login') router.push('/login')
                else setAuthorized(true)
                return
            }

            if (pathname === '/login') {
                router.push('/')
                return
            }

            // --- LÓGICA DE PERMISOS ---

            // 1. Obtener el rol del usuario
            const { data: perfil } = await supabase
                .from('perfiles_usuarios')
                .select('rol')
                .eq('id', session.user.id)
                .single()

            const esAdmin = perfil?.rol === 'admin'

            // 2. Reglas de Protección

            // A. El Dashboard principal (/admin) es SOLO para Admins
            if (pathname === '/admin' && !esAdmin) {
                alert("Acceso denegado: Solo administradores.")
                router.push('/') // Lo regresa a la caja
                return
            }

            // B. La página de Altas (/admin/altas) es para Admin Y Cajeros. 
            // (No necesitamos if aquí porque ambos pasan, pero lo dejo claro como comentario)

            // C. Si intenta borrar usuarios o tarifas (acciones server), se valida en el back, 
            // pero aquí protegemos la vista.

            setAuthorized(true)
        }

        checkUser()
    }, [pathname, router])

    if (!authorized) {
        return (
            <div className="h-screen w-screen flex items-center justify-center bg-gray-50">
                <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
            </div>
        )
    }

    return <>{children}</>
}