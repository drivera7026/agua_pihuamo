'use server'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { revalidatePath } from "next/cache";
import { registrarMovimiento } from "@/lib/log";

type DatosFacturacion = {
    requiereFactura: boolean;
    rfc?: string;
    razonSocial?: string;
    regimenFiscal?: string;
    usoCfdi?: string;
    codigoPostal?: string;
    email?: string;
}

export async function procesarPago(
    predioId: string,
    cuentaCatastral: string,
    totalCobrar: number,
    detalles: any[], // Estos son los años seleccionados (ej: solo 2021 y 2022)
    metodoPago: string,
    datosFacturacion: DatosFacturacion,
    sesionId: string,
    folioManual: string
) {
    // 1. CREAR CLIENTE SUPABASE
    const cookieStore = await cookies()
    const supabase = createServerClient(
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

    // 2. OBTENER USUARIO
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { success: false, message: "No hay sesión de usuario activa." }
    }

    // 3. CALCULAR EL DESGLOSE EXACTO
    let sumaBase = 0
    let sumaTratamiento = 0
    let sumaObra = 0
    let sumaRecargos = 0
    let sumaMulta = 0
    let sumaGastos = 0
    let sumaDescuento = 0

    // Lista para identificar qué años estamos pagando realmente
    const aniosPagados: number[] = []

    detalles.forEach(anio => {
        if (anio.estado === 'DEUDA' && anio.desglose) {

            aniosPagados.push(anio.anio) // Guardamos el año para el cálculo final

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
                } else if (concepto.includes('gasto') || concepto.includes('cobranza') || concepto.includes('ejecucion')) {
                    sumaGastos += monto
                } else if (monto < 0) {
                    sumaDescuento += Math.abs(monto)
                }
            })
        }
    })

    // --- CÁLCULO INTELIGENTE DEL ÚLTIMO AÑO ---
    // Si no hay detalles (raro), usamos el año actual como fallback.
    // Si hay detalles, tomamos el MÁXIMO de los años pagados.
    const ultimoAnioCalculado = aniosPagados.length > 0
        ? Math.max(...aniosPagados)
        : new Date().getFullYear();

    // 4. GUARDAR EL PAGO (SIN folio_interno)
    const { data, error } = await supabase.from('pagos').insert({
        predio_id: predioId,
        total_pagado: totalCobrar,
        metodo_pago: metodoPago,
        fecha_pago: new Date().toISOString(),

        // Desglose completo
        monto_base: sumaBase,
        monto_tratamiento: sumaTratamiento,
        monto_obra: sumaObra,
        monto_recargos: sumaRecargos,
        monto_multa: sumaMulta,
        monto_gastos_cobranza: sumaGastos,

        // Datos de control
        // IMPORTANTE: Guardamos el año fiscal principal del movimiento (el más alto pagado)
        anio_fiscal_pagado: ultimoAnioCalculado,
        cajero_id: user.id,
        sesion_caja_id: sesionId,

        // Facturación
        requiere_factura: datosFacturacion.requiereFactura,
        rfc_facturacion: datosFacturacion.rfc || null,

        // ÚNICO FOLIO: El de Contpaq (manual)
        folio_contpaq: folioManual
    })
        .select()
        .single()

    if (error) {
        console.error("Error al insertar pago:", error);
        return { success: false, message: "Error al registrar el pago en base de datos." };
    }

    // --- ACTUALIZAR EL PREDIO ---
    // Actualizamos 'ultimo_anio_pagado' con el cálculo que hicimos arriba.
    // Esto evita que se marque como pagado hasta 2026 si solo pagó 2022.
    const { error: errorUpdate } = await supabase.from('predios')
        .update({
            ultimo_anio_pagado: ultimoAnioCalculado,
            estado_servicio: 'ACTIVO', // Aseguramos que se reactive si estaba suspendido
            activo: true
        })
        .eq('id', predioId)

    if (errorUpdate) {
        console.error("Error al actualizar predio:", errorUpdate);
    }

    // 5. ACTUALIZAR SALDO CAJA
    const { error: rpcError } = await supabase.rpc('incrementar_caja', {
        x_sesion_id: sesionId,
        x_monto: totalCobrar
    })
    if (rpcError) console.log("Nota: RPC no configurado.")

    // 6. BITÁCORA
    try {
        await registrarMovimiento(
            user.id,
            'PAGO',
            'pagos',
            `Cobro de $${totalCobrar} al predio ${cuentaCatastral} (Hasta año ${ultimoAnioCalculado}) - Folio: ${folioManual}`
        )
    } catch (e) { }

    revalidatePath('/');

    return { success: true, message: "Pago registrado", folio: folioManual };
}