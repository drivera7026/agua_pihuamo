// src/lib/log.ts
import { supabase } from '@/lib/supabase'

export async function registrarMovimiento(
    usuario_id: string | undefined,
    // AQUÍ AGREGAMOS 'SUSPENSION' Y 'REACTIVACION' AL FINAL 👇
    accion: 'ALTA' | 'BAJA' | 'EDICION' | 'PAGO' | 'TRANSFERENCIA' | 'SESION' | 'SUSPENSION' | 'REACTIVACION' | 'CONFIG' | 'SEGURIDAD' | 'TRASPASO',
    tabla: string,
    detalle: string
) {
    if (!usuario_id) return

    try {
        await supabase.from('bitacora').insert({
            usuario_id,
            accion,
            tabla,
            detalle
        })
    } catch (error) {
        console.error("Error log:", error)
    }
}