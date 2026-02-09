// src/lib/calculadora.ts

export interface TarifaConfig {
    anio: number;
    cuota_base: number;
    pct_tratamiento: number;
    pct_obra: number;
    pct_multa: number;
    pct_gastos_cobranza: number;
    // Códigos Contpaq
    codigo_contpaq_agua: string;
    codigo_contpaq_tratamiento: string;
    codigo_contpaq_obra: string;
    codigo_contpaq_recargos: string;
    codigo_contpaq_multa: string;
    codigo_contpaq_gastos_cobranza: string;
}

// --- HELPER DE REDONDEO FINANCIERO ---
// Corta cualquier número a 2 decimales exactos. Ej: 10.559 -> 10.56
const money = (val: number) => {
    return Math.round((val + Number.EPSILON) * 100) / 100;
}

export function calcularEstadoCuenta(
    anioInicio: number,
    ultimoAnioPagado: number,
    esPensionado: boolean,
    tarifasDb: Record<number, TarifaConfig>,
    aplicarDecreto: boolean = false // <--- NUEVO PARÁMETRO (Por defecto es falso para no romper nada)
) {

    const fechaHoy = new Date();
    const anioActual = fechaHoy.getFullYear();
    const mesActual = fechaHoy.getMonth() + 1;

    const detalle: any[] = [];
    let granTotal = 0;

    // Fallback de seguridad
    const configDefault: TarifaConfig = {
        anio: anioActual, cuota_base: 1206.72,
        pct_tratamiento: 0.20, pct_obra: 0.03, pct_multa: 0.10, pct_gastos_cobranza: 0.05,
        codigo_contpaq_agua: '78', codigo_contpaq_tratamiento: '79', codigo_contpaq_obra: '80',
        codigo_contpaq_recargos: '201', codigo_contpaq_multa: '202', codigo_contpaq_gastos_cobranza: '203'
    };

    // Aseguramos que el "ultimoAnioPagado" tenga un valor lógico
    const limitePagado = ultimoAnioPagado || 2020;

    for (let anio = anioInicio; anio <= anioActual; anio++) {

        // Si el año ya está pagado, lo saltamos visualmente o lo marcamos en 0
        if (anio <= limitePagado) {
            detalle.push({ anio, estado: 'PAGADO', total: 0, desglose: [] });
            continue;
        }

        // Si llegamos aquí, es DEUDA real
        const config = tarifasDb[anio] || tarifasDb[anioActual] || configDefault;
        const tarifa = Number(config.cuota_base); // Base sin redondear aun (suele venir bien)

        let subtotal = 0;
        const desglose: any[] = [];

        // 1. Conceptos Base (Redondeamos cada uno individualmente)
        const saneamiento = money(tarifa * Number(config.pct_tratamiento));
        const obra = money(tarifa * Number(config.pct_obra));

        // Sumamos al subtotal (usamos money para asegurar la suma exacta)
        subtotal = money(tarifa + saneamiento + obra);

        desglose.push({ concepto: "Cuota Base", monto: tarifa, codigo: config.codigo_contpaq_agua });
        desglose.push({ concepto: `Saneamiento (${Number(config.pct_tratamiento) * 100}%)`, monto: saneamiento, codigo: config.codigo_contpaq_tratamiento });
        desglose.push({ concepto: `Obra Hidráulica (${Number(config.pct_obra) * 100}%)`, monto: obra, codigo: config.codigo_contpaq_obra });

        // 2. Descuentos o Recargos
        if (anio === anioActual) {
            // === AÑO ACTUAL (Aplican Descuentos) ===
            let descuento = 0;
            let nombre = "";
            let codigoDesc = "DESC";

            if (esPensionado) {
                descuento = money(tarifa * 0.50);
                nombre = "Desc. Pensionado INAPAM (-50%)";
            }
            else if (mesActual <= 2) {
                descuento = money(tarifa * 0.15);
                nombre = "Pronto Pago Ene-Feb (-15%)";
            }
            else if (mesActual === 3) {
                descuento = money(tarifa * 0.05);
                nombre = "Pronto Pago Marzo (-5%)";
            }

            if (descuento > 0) {
                subtotal = money(subtotal - descuento);
                desglose.push({ concepto: nombre, monto: -descuento, es_descuento: true, codigo: codigoDesc });
            }

        } else {
            // === AÑOS ANTERIORES (Aplican Recargos) ===

            // --- NUEVA LÓGICA DEL DECRETO ---
            if (aplicarDecreto) {
                // Si el decreto está activo, mostramos los conceptos pero con costo $0.00
                desglose.push({
                    concepto: `Recargos (Condonados)`,
                    monto: 0,
                    codigo: config.codigo_contpaq_recargos
                });
                desglose.push({
                    concepto: `Multa (Condonada)`,
                    monto: 0,
                    codigo: config.codigo_contpaq_multa
                });
                desglose.push({
                    concepto: `Gastos (Condonados)`,
                    monto: 0,
                    codigo: config.codigo_contpaq_gastos_cobranza
                });
                // NO sumamos nada al subtotal aquí

            } else {
                // --- LÓGICA ORIGINAL (Tu código intacto) ---
                const mesesAtraso = (anioActual - anio) * 12;

                // Nota: Aquí podrías ajustar la lógica de recargos si necesitas tope o algo diferente
                // Por ahora mantenemos tu lógica, pero redondeando el resultado final
                const factorRecargo = (mesesAtraso / 6) / 100; // Ojo, verifica si esto es correcto fiscalmente
                const recargos = money(tarifa * factorRecargo);

                const multa = money(tarifa * Number(config.pct_multa));
                const gastos = money(tarifa * Number(config.pct_gastos_cobranza));

                subtotal = money(subtotal + recargos + multa + gastos);

                desglose.push({ concepto: `Recargos`, monto: recargos, codigo: config.codigo_contpaq_recargos });
                desglose.push({ concepto: `Multa (${Number(config.pct_multa) * 100}%)`, monto: multa, codigo: config.codigo_contpaq_multa });
                desglose.push({ concepto: `Gastos (${Number(config.pct_gastos_cobranza) * 100}%)`, monto: gastos, codigo: config.codigo_contpaq_gastos_cobranza });
            }
        }

        detalle.push({ anio, estado: 'DEUDA', total: subtotal, desglose });

        // Sumamos al gran total (redondeando de nuevo por seguridad)
        granTotal = money(granTotal + subtotal);
    }

    return { detalle: detalle.reverse(), granTotal };
}