'use server'

import { createClient } from '@supabase/supabase-js'
import { revalidatePath } from "next/cache";

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function procesarPagoLinea(
    predioId: string,
    total: number,
    items: any[],
    folioUnico: string,
    stripeId?: string
) {
    try {
        // 1. Calcular último año pagado
        const aniosPagados = items.map((i: any) => i.anio);
        const nuevoUltimoAnio = Math.max(...aniosPagados);

        // 2. CALCULAR LOS DESGLOSES PARA TUS COLUMNAS
        // Sumamos concepto por concepto para llenar tus campos monto_base, monto_obra, etc.
        let sumaBase = 0
        let sumaTratamiento = 0
        let sumaObra = 0
        let sumaRecargos = 0
        let sumaMulta = 0
        let sumaGastos = 0

        items.forEach(anio => {
            if (anio.desglose) {
                anio.desglose.forEach((d: any) => {
                    const concepto = d.concepto.toLowerCase()
                    const monto = Number(d.monto)

                    if (concepto.includes('base') || concepto.includes('cuota')) {
                        sumaBase += monto
                    } else if (concepto.includes('saneamiento') || concepto.includes('tratamiento')) {
                        sumaTratamiento += monto
                    } else if (concepto.includes('obra') || concepto.includes('infraestructura')) {
                        sumaObra += monto
                    } else if (concepto.includes('recargo')) {
                        sumaRecargos += monto
                    } else if (concepto.includes('multa')) {
                        sumaMulta += monto
                    } else if (concepto.includes('gasto') || concepto.includes('cobranza')) {
                        sumaGastos += monto
                    }
                })
            }
        })

        // 3. Insertar Pago (USANDO TUS COLUMNAS EXISTENTES)
        const { error: errorPago } = await supabaseAdmin.from('pagos').insert({
            predio_id: predioId,
            total_pagado: total,

            // Llenamos tus columnas desglosadas:
            monto_base: sumaBase,
            monto_tratamiento: sumaTratamiento,
            monto_obra: sumaObra,
            monto_recargos: sumaRecargos,
            monto_multa: sumaMulta,
            monto_gastos_cobranza: sumaGastos,

            metodo_pago: 'TARJETA_WEB',
            fecha_pago: new Date().toISOString(),

            // Quitamos 'detalle_conceptos' que no existe.
            // Si necesitas guardar el JSON de respaldo en algún lado, avísame, 
            // pero con los montos desglosados suele ser suficiente para contabilidad.

            anio_fiscal_pagado: nuevoUltimoAnio,
            cajero_id: null,
            sesion_caja_id: null,

            folio_contpaq: folioUnico,
            requiere_factura: false,
            stripe_id: stripeId
        })

        if (errorPago) throw new Error("Error BD Pagos: " + errorPago.message);

        // 4. Actualizar Predio
        const { error: errorUpdate } = await supabaseAdmin.from('predios')
            .update({
                ultimo_anio_pagado: nuevoUltimoAnio,
                estado_servicio: 'ACTIVO',
                activo: true
            })
            .eq('id', predioId);

        if (errorUpdate) throw new Error("Error BD Predios: " + errorUpdate.message);

        revalidatePath('/pagos');
        return { success: true, message: "Pago Aprobado" };

    } catch (error: any) {
        console.error("Error pago linea:", error);
        return { success: false, message: error.message };
    }
}