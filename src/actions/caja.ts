'use server'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { registrarMovimiento } from "@/lib/log"

// 1. TU HELPER PARA CLIENTE DE SERVIDOR (Sin cambios)
async function crearClienteServidor() {
    const cookieStore = await cookies()

    // --- DEBUG: IMPRIMIR COOKIES EN LA CONSOLA ---
    // const todas = cookieStore.getAll().map(c => c.name)
    // console.log("🍪 COOKIES:", todas)
    // ---------------------------------------------

    return createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() { return cookieStore.getAll() },
                setAll(cookiesToSet) {
                    try {
                        cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
                    } catch { }
                },
            },
        }
    )
}

// 2. OBTENER SESIÓN ACTIVA (Sin cambios mayores, lógica original)
export async function obtenerSesionActiva() {
    const supabase = await crearClienteServidor()

    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (!user) {
        console.error("❌ Auth Error:", authError)
        return { success: false, error: "No hay usuario autenticado." }
    }

    // A. Buscamos sesión abierta
    const { data: sesionAbierta } = await supabase
        .from('caja_sesiones')
        .select('id')
        .eq('cajero_id', user.id)
        .eq('estado', 'ABIERTA')
        .single()

    if (sesionAbierta) {
        return { success: true, id: sesionAbierta.id }
    }

    // B. Abrimos nueva si no existe
    const { data: nuevaSesion, error } = await supabase
        .from('caja_sesiones')
        .insert({ cajero_id: user.id, estado: 'ABIERTA' })
        .select('id')
        .single()

    if (error) {
        console.error("❌ ERROR BD:", error)
        return { success: false, error: `Error BD: ${error.message}` }
    }

    // Log de inicio
    try {
        await registrarMovimiento(user.id, 'SESION', 'caja_sesiones', 'Inició turno de caja')
    } catch (e) { console.log("Log error:", e) }

    return { success: true, id: nuevaSesion.id }
}

// 3. CERRAR TURNO (Sin cambios mayores)
export async function cerrarTurnoCaja(sesion_id: string) {
    const supabase = await crearClienteServidor()
    const { data: { user } } = await supabase.auth.getUser()

    await supabase.from('caja_sesiones')
        .update({ fecha_fin: new Date().toISOString(), estado: 'CERRADA' })
        .eq('id', sesion_id)

    if (user) {
        try {
            await registrarMovimiento(user.id, 'SESION', 'caja_sesiones', 'Cerró turno de caja')
        } catch (e) { }
    }
}

// 4. NUEVA FUNCIÓN: CALCULAR EL CORTE (AGREGADA) 🟢
// En src/actions/caja.ts

export async function obtenerResumenCorte(sesionId: string) {
    const supabase = await crearClienteServidor()

    try {
        // CAMBIO: Ahora traemos también el número de cuenta del predio
        const { data: pagos, error } = await supabase
            .from('pagos')
            .select(`
                id, 
                total_pagado, 
                metodo_pago, 
                fecha_pago, 
                predios ( cuenta_catastral )
            `)
            .eq('sesion_caja_id', sesionId)
            .order('fecha_pago', { ascending: false }) // Los más recientes primero

        if (error) throw error

        // Calculamos totales (igual que antes)
        const resumen = {
            efectivo: 0,
            tarjeta: 0,
            transferencia: 0,
            total: 0,
            cantidad_pagos: pagos?.length || 0,
            lista_pagos: pagos // <--- AGREGAMOS LA LISTA AQUÍ PARA LA TABLA
        }

        pagos?.forEach(p => {
            const monto = Number(p.total_pagado) || 0
            const metodo = (p.metodo_pago || 'otros').toLowerCase()
            resumen.total += monto

            if (metodo.includes('efectivo')) resumen.efectivo += monto
            else if (metodo.includes('tarjeta')) resumen.tarjeta += monto
            else if (metodo.includes('transferencia')) resumen.transferencia += monto
        })

        return { success: true, resumen }

    } catch (error: any) {
        console.error("Error calculando corte:", error)
        return { success: false, message: error.message }
    }
}