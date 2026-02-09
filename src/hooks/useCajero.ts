import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useReactToPrint } from 'react-to-print'
import { supabase } from '@/lib/supabase'
import { obtenerSesionActiva, cerrarTurnoCaja, obtenerResumenCorte } from '@/actions/caja'
import { procesarPago } from '@/actions/pagos'
import { calcularEstadoCuenta, TarifaConfig } from '@/lib/calculadora'
import { Predio } from '@/types'

// Helper para evitar errores de punto flotante en sumas
const money = (val: number) => Math.round((val + Number.EPSILON) * 100) / 100;

export function useCajero() {
    const router = useRouter()

    // ESTADOS DE SESIÓN Y CARGA
    const [sesionId, setSesionId] = useState<string | null>(null)
    const [rol, setRol] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    const [tarifasMap, setTarifasMap] = useState<Record<number, TarifaConfig>>({})

    // ESTADOS DE OPERACIÓN
    const [busqueda, setBusqueda] = useState('')
    const [resultados, setResultados] = useState<any[]>([])
    const [predio, setPredio] = useState<Predio | null>(null)
    const [estadoCuenta, setEstadoCuenta] = useState<any>(null)
    const [foliosPorAnio, setFoliosPorAnio] = useState<Record<number, string>>({})
    const [decretoActivo, setDecretoActivo] = useState(false);

    // --- NUEVOS ESTADOS PARA PAGO PARCIAL ---
    const [aniosSeleccionados, setAniosSeleccionados] = useState<number[]>([]);
    const [totalSeleccionado, setTotalSeleccionado] = useState(0);

    // ESTADOS DE PAGO
    const [pagando, setPagando] = useState(false)
    const [datosTicket, setDatosTicket] = useState<any>(null)
    const [metodoPago, setMetodoPago] = useState('EFECTIVO')
    const [requiereFactura, setRequiereFactura] = useState(false)
    const [datosFiscales, setDatosFiscales] = useState({ rfc: '', razonSocial: '', codigoPostal: '', email: '' })

    // ESTADOS DE CORTE
    const [modalCorteOpen, setModalCorteOpen] = useState(false)
    const [resumenCorte, setResumenCorte] = useState<any>(null)

    // OTROS
    const [subiendoIne, setSubiendoIne] = useState(false)

    // REFS IMPRESIÓN
    const ticketRef = useRef<HTMLDivElement>(null)
    const ticketCorteRef = useRef<HTMLDivElement>(null)

    const handlePrintTicket = useReactToPrint({
        contentRef: ticketRef,
        documentTitle: `Ticket-${datosTicket?.folio || 'Pago'}`
    })

    const handlePrintCorte = useReactToPrint({
        contentRef: ticketCorteRef,
        documentTitle: `Corte-${new Date().toLocaleDateString()}`
    })

    // --- 1. INICIALIZACIÓN ---
    useEffect(() => {
        const init = async () => {
            const resSesion: any = await obtenerSesionActiva()
            if (resSesion?.success) setSesionId(resSesion.id)

            const { data: { user } } = await supabase.auth.getUser()
            if (user) {
                const { data } = await supabase.from('perfiles_usuarios').select('rol').eq('id', user.id).single()
                setRol(data?.rol)
            }

            const { data: tarifas } = await supabase.from('tarifas_config').select('*')
            if (tarifas) {
                const mapa: Record<number, TarifaConfig> = {}
                tarifas.forEach((t: any) => mapa[t.anio] = t)
                setTarifasMap(mapa)
            }

            const { data: config } = await supabase
                .from('configuracion')
                .select('valor_booleano')
                .eq('clave', 'decreto_activo')
                .single();

            if (config) setDecretoActivo(config.valor_booleano);
        }
        init()

        const canal = supabase.channel('cambios-decreto')
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'configuracion', filter: 'clave=eq.decreto_activo' },
                (payload: any) => {
                    console.log("🔔 Cambio detectado en decreto:", payload.new.valor_booleano)
                    setDecretoActivo(payload.new.valor_booleano)
                }
            )
            .subscribe()

        return () => { supabase.removeChannel(canal) }
    }, [])

    // --- RECALCULAR SI CAMBIA EL DECRETO ---
    useEffect(() => {
        if (predio && tarifasMap && Object.keys(tarifasMap).length > 0) {
            // Recalcular montos
            const ultimoAnio = (predio as any).ultimo_anio_pagado || 2020; // Type cast seguro
            const nuevoCalculo = calcularEstadoCuenta(
                predio.fecha_inicio_servicio,
                ultimoAnio,
                predio.contribuyentes.es_pensionado,
                tarifasMap,
                decretoActivo
            );
            setEstadoCuenta(nuevoCalculo);

            // ACTUALIZAR TOTAL SELECCIONADO CON LOS NUEVOS MONTOS
            // Mantenemos los mismos años seleccionados, pero sumamos sus nuevos valores
            const nuevoTotal = nuevoCalculo.detalle
                .filter((d: any) => aniosSeleccionados.includes(d.anio))
                .reduce((acc: number, curr: any) => money(acc + curr.total), 0);

            setTotalSeleccionado(nuevoTotal);
        }
    }, [decretoActivo])

    // --- 2. BÚSQUEDA Y SELECCIÓN ---
    const buscarContribuyente = async () => {
        if (busqueda.length < 3) return
        setLoading(true); setResultados([]); setPredio(null); setDatosTicket(null)

        const { data } = await supabase.rpc('buscar_predios', { termino: busqueda })
            .select(`*, contribuyentes (*), pagos (anio_fiscal_pagado, folio_contpaq), suspensiones(*)`).limit(50)

        if (data?.length === 1) seleccionarPredio(data[0])
        else if (data && data.length > 0) setResultados(data)
        else alert("No se encontraron resultados.")

        setLoading(false)
    }

    const seleccionarPredio = (dataPredio: any) => {
        const mapaFolios: Record<number, string> = {}
        if (dataPredio.pagos) {
            dataPredio.pagos.forEach((p: any) => {
                if (p.folio_contpaq) mapaFolios[p.anio_fiscal_pagado] = p.folio_contpaq
            })
        }
        setFoliosPorAnio(mapaFolios)

        const ultimoAnio = dataPredio.ultimo_anio_pagado || 2020
        const calculo = calcularEstadoCuenta(
            dataPredio.fecha_inicio_servicio,
            ultimoAnio,
            dataPredio.contribuyentes.es_pensionado,
            tarifasMap,
            decretoActivo
        )
        setPredio(dataPredio)
        setEstadoCuenta(calculo)

        // --- INICIALIZAR SELECCIÓN: TODO LO QUE SEA DEUDA SE MARCA POR DEFECTO ---
        const aniosDeuda = calculo.detalle
            .filter((d: any) => d.estado === 'DEUDA')
            .map((d: any) => d.anio);

        setAniosSeleccionados(aniosDeuda);
        setTotalSeleccionado(calculo.granTotal); // Al inicio es todo

        setResultados([])
    }

    // --- NUEVA LÓGICA: PAGO PARCIAL CON PRELACIÓN ---
    const toggleAnioPago = (anioClick: number) => {
        if (!estadoCuenta) return;

        // 1. Obtener lista ordenada de deudas
        const listaDeuda = estadoCuenta.detalle
            .filter((d: any) => d.estado === 'DEUDA')
            .sort((a: any, b: any) => a.anio - b.anio);

        const estabaSeleccionado = aniosSeleccionados.includes(anioClick);
        let nuevosSeleccionados: number[] = [];

        if (estabaSeleccionado) {
            // DESELECCIONAR: Si quito 2024, se quitan los futuros (2025, 2026).
            // Me quedo con los menores estrictos (<)
            nuevosSeleccionados = listaDeuda
                .filter((d: any) => d.anio < anioClick)
                .map((d: any) => d.anio);
        } else {
            // SELECCIONAR: Si marco 2023, marco los anteriores (2021, 2022).
            // Me quedo con los menores o iguales (<=)
            nuevosSeleccionados = listaDeuda
                .filter((d: any) => d.anio <= anioClick)
                .map((d: any) => d.anio);
        }

        setAniosSeleccionados(nuevosSeleccionados);

        // 2. Recalcular Total ($) solo de lo seleccionado
        const nuevoTotal = estadoCuenta.detalle
            .filter((d: any) => nuevosSeleccionados.includes(d.anio))
            .reduce((acc: number, curr: any) => money(acc + curr.total), 0);

        setTotalSeleccionado(nuevoTotal);
    }

    // --- 3. GESTIÓN INAPAM ---
    const handleSubirIne = async (e: React.ChangeEvent<HTMLInputElement>) => {
        // ... (Tu código INAPAM sigue igual) ...
        if (!e.target.files?.[0] || !predio) return
        setSubiendoIne(true)
        try {
            const file = e.target.files[0]
            const name = `inapam-${predio.contribuyentes.id}-${Date.now()}.jpg`
            const { error: uploadError } = await supabase.storage.from('documentos').upload(name, file)
            if (uploadError) throw uploadError
            const { data } = supabase.storage.from('documentos').getPublicUrl(name)
            await supabase.from('contribuyentes').update({ es_pensionado: true, url_inapam: data.publicUrl }).eq('id', predio.contribuyentes.id)

            const { data: updated } = await supabase.from('predios').select(`*, contribuyentes (*), pagos (*)`).eq('id', predio.id).single()
            if (updated) seleccionarPredio(updated)
            alert("Descuento aplicado correctamente.")
        } catch (e: any) {
            console.error(e)
            alert("Error al subir INE: " + e.message)
        } finally {
            setSubiendoIne(false)
        }
    }

    const handleEliminarIne = async () => {
        // ... (Tu código INAPAM sigue igual) ...
        if (!predio || !confirm("¿Retirar descuento de pensionado?")) return
        setSubiendoIne(true)
        try {
            await supabase.from('contribuyentes').update({ es_pensionado: false, url_inapam: null }).eq('id', predio.contribuyentes.id)
            const { data: updated } = await supabase.from('predios').select(`*, contribuyentes (*), pagos (*)`).eq('id', predio.id).single()
            if (updated) seleccionarPredio(updated)
        } catch (e) {
            alert("Error al eliminar descuento")
        } finally {
            setSubiendoIne(false)
        }
    }

    // --- 4. COBRO (ACTUALIZADO PARA PAGO PARCIAL) ---
    const handleCobrar = async (folioManual: string) => {
        if (!predio || !estadoCuenta || !sesionId) return
        if (aniosSeleccionados.length === 0) {
            alert("Debes seleccionar al menos un año para pagar.");
            return;
        }

        setPagando(true)

        // FILTRAR SOLO LOS AÑOS SELECCIONADOS
        const itemsAProcesar = estadoCuenta.detalle.filter((d: any) =>
            d.estado === 'DEUDA' && aniosSeleccionados.includes(d.anio)
        );

        try {
            const res = await procesarPago(
                predio.id,
                predio.cuenta_catastral,
                totalSeleccionado, // <--- Enviamos el total parcial
                itemsAProcesar,    // <--- Enviamos solo los items seleccionados
                metodoPago,
                { ...datosFiscales, requiereFactura },
                sesionId,
                folioManual
            )

            // ... dentro de handleCobrar ...
            if (res.success) {
                // 1. PREPARAR TICKET (Se guarda en estado para poder imprimirlo)
                setDatosTicket({
                    folio: res.folio,
                    fecha: new Date().toLocaleString(),
                    cliente: predio.contribuyentes.nombre_completo,
                    cuenta: predio.cuenta_catastral,
                    ubicacion: `${predio.calle} #${predio.numero_exterior}`,
                    items: itemsAProcesar.map((d: any) => ({
                        titulo: `AÑO ${d.anio}`,
                        total: d.total,
                        desglose: d.desglose
                    })),
                    total: totalSeleccionado,
                    metodoPago
                })

                // 2. RECARGAR EL PREDIO (Para ver los cambios "En Vivo")
                // En vez de borrar todo, pedimos la versión actualizada a la BD
                const { data: predioActualizado } = await supabase
                    .from('predios')
                    .select(`*, contribuyentes (*), pagos (anio_fiscal_pagado, folio_contpaq), suspensiones(*)`)
                    .eq('id', predio.id)
                    .single()

                if (predioActualizado) {
                    seleccionarPredio(predioActualizado) // Recalcula y pone en VERDE lo pagado
                }

                // 3. LIMPIEZA PARCIAL (Solo limpiamos la selección de pago, no al cliente)
                setAniosSeleccionados([])
                setTotalSeleccionado(0)
                setBusqueda('') // Limpiamos buscador por estética

                // 4. CONFIRMACIÓN E IMPRESIÓN
                // Damos 500ms para que React actualice el "Ticket Invisible" antes de llamar a imprimir
                setTimeout(() => {
                    if (confirm("✅ Pago registrado correctamente.\n\n¿Deseas imprimir el ticket ahora?")) {
                        handlePrintTicket()
                    }
                }, 500)

            } else {
                alert("Error: " + res.message)
            }
        } catch (error) {
            console.error(error)
            alert("Error de conexión al procesar el pago.")
        } finally {
            setPagando(false)
        }
    }

    // --- 5. CORTE Y SALIDA ---
    const abrirCorte = async () => {
        if (!sesionId) return
        const res = await obtenerResumenCorte(sesionId)
        if (res.success) { setResumenCorte(res.resumen); setModalCorteOpen(true) }
    }

    const cerrarSesionTotal = async () => {
        if (sesionId) await cerrarTurnoCaja(sesionId)
        await supabase.auth.signOut()
        router.push('/login')
    }

    return {
        // Datos básicos
        sesionId, rol, loading, busqueda, resultados, predio, estadoCuenta, foliosPorAnio,
        pagando, datosTicket, metodoPago, requiereFactura, datosFiscales, subiendoIne,
        modalCorteOpen, resumenCorte, ticketRef, ticketCorteRef,
        decretoActivo,

        // NUEVOS DATOS EXPORTADOS
        aniosSeleccionados, // Array [2020, 2021...]
        totalSeleccionado,  // Monto a cobrar ($)

        // Setters simples
        setBusqueda, setMetodoPago, setRequiereFactura, setDatosFiscales, setPredio, setDatosTicket, setModalCorteOpen,

        // Acciones
        buscarContribuyente, seleccionarPredio, handleSubirIne, handleEliminarIne, handleCobrar,
        handlePrintTicket, handlePrintCorte, abrirCorte, cerrarSesionTotal,

        // NUEVA ACCIÓN EXPORTADA
        toggleAnioPago
    }
}