'use server'

import Stripe from 'stripe'
import { headers } from 'next/headers'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2025-12-15.clover', // Usa la versión que te sugiera VS Code o la más reciente
})

export async function crearSesionStripe(
    items: any[],      // Los años seleccionados
    totalPagar: number,
    predioId: string,
    cuentaCatastral: string,
    folioWeb: string
) {
    try {
        const headerList = await headers();
        const origin = headerList.get('origin') || 'http://localhost:3000'; // Detecta tu dominio automáticamente

        // 1. Crear la sesión en Stripe
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            locale: 'es',
            line_items: [
                {
                    price_data: {
                        currency: 'mxn',
                        product_data: {
                            name: `Pago de Agua - Cuenta: ${cuentaCatastral}`,
                            description: `Pago de ${items.length} año(s) seleccionados. Folio: ${folioWeb}`,
                        },
                        unit_amount: Math.round(totalPagar * 100), // Stripe usa centavos (100 pesos = 10000 centavos)
                    },
                    quantity: 1,
                },
            ],
            mode: 'payment',
            // METADATA: Aquí guardamos los datos importantes para leerlos cuando el pago sea exitoso
            metadata: {
                predioId,
                folioWeb,
                // Guardamos los años como string separado por comas para saber qué pagó
                aniosPagados: items.map((i: any) => i.anio).join(','),
            },
            // URLs a donde redirige Stripe
            success_url: `${origin}/pagos?exito=true&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${origin}/pagos?cancelado=true`,
        })

        return { url: session.url }

    } catch (error: any) {
        console.error("Error Stripe:", error)
        return { error: error.message }
    }
}