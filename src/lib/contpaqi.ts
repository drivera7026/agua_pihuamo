// src/lib/contpaqi.ts

// --- TIPOS DE DATOS ---
export interface ConceptoContpaq {
    CodigoProducto: string;
    Cantidad: number;
    Precio: number;
    Observacion?: string;
}

export interface FacturaPayload {
    CodigoCliente: string;
    Conceptos: ConceptoContpaq[];
}

// ==========================================
// 1. TIMBRAR FACTURA (Simulación de venta)
// ==========================================
export async function timbrarEnContpaqi(payload: FacturaPayload) {
    const API_URL = process.env.CONTPAQ_API_URL;

    // MODO SIMULACIÓN (Si no hay API configurada)
    if (!API_URL) {
        console.log("--> [CONTPAQ] Timbrando Factura para:", payload.CodigoCliente);
        console.log("--> Conceptos:", payload.Conceptos.length);

        // Simulamos una pequeña espera de red
        await new Promise(resolve => setTimeout(resolve, 800));

        return {
            exito: true,
            folioUUID: `UUID-SIM-${Date.now().toString().slice(-6)}`, // Folio falso único
            serie: "A"
        };
    }

    // MODO REAL (Cuando tengas el servidor)
    try {
        const res = await fetch(`${API_URL}/timbrar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!res.ok) throw new Error("Error HTTP Contpaq: " + res.status);
        return await res.json();

    } catch (error) {
        console.error("Error conectando a Contpaq:", error);
        return { exito: false, error: "No se pudo conectar al servidor de facturas" };
    }
}

// ==========================================
// 2. CREAR CLIENTE (Alta de Contribuyente)
// ==========================================
export async function crearClienteContpaqi(cliente: { nombre: string, rfc?: string, email?: string }) {
    const API_URL = process.env.CONTPAQ_API_URL;

    if (!API_URL) {
        console.log("--> [CONTPAQ] Creando Cliente Nuevo:", cliente.nombre);
        return { exito: true, id_contpaq: "CTE-NUEVO" };
    }

    try {
        const res = await fetch(`${API_URL}/clientes`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                RazonSocial: cliente.nombre,
                RFC: cliente.rfc || "XAXX010101000",
                Email1: cliente.email,
                UsoCFDI: "S01" // Por defecto "Sin efectos fiscales"
            })
        });

        if (!res.ok) throw new Error("Error creando cliente");
        return await res.json();

    } catch (error) {
        console.error("Error Contpaq Clientes:", error);
        return { exito: false, error: "Error de conexión" };
    }
}

// ==========================================
// 3. CREAR SERVICIO (Alta de Tarifa/Año)
// ==========================================
export async function crearServicioContpaqi(servicio: { codigo: string, nombre: string, precio: number }) {
    const API_URL = process.env.CONTPAQ_API_URL;

    if (!API_URL) {
        console.log(`--> [CONTPAQ] Creando Servicio [${servicio.codigo}]: ${servicio.nombre} ($${servicio.precio})`);
        return { exito: true };
    }

    try {
        const res = await fetch(`${API_URL}/productos`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                Codigo: servicio.codigo,
                Nombre: servicio.nombre,
                Precio: servicio.precio,
                Tipo: "Servicio",
                ClaveSAT: "93161700" // Clave genérica de Admón Tributaria (ajustar según necesidad)
            })
        });

        if (!res.ok) throw new Error("Error creando servicio");
        return await res.json();

    } catch (error) {
        console.error("Error Contpaq Productos:", error);
        return { exito: false };
    }
}