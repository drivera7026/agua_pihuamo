'use server'

import { supabase } from "@/lib/supabase" // Tu cliente estático (para consultas generales)
import { createServerClient } from "@supabase/ssr" // Necesario para saber QUIÉN está logueado
import { cookies } from "next/headers"
import { crearClienteContpaqi } from "@/lib/contpaqi"
import { createClient } from '@supabase/supabase-js'

// --- HELPER: CLIENTE DE SERVIDOR (Para obtener sesión actual) ---
// Usamos esto en lugar del cliente estático solo para obtener el usuario actual
async function getSessionClient() {
    const cookieStore = await cookies()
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

// --- FUNCIÓN PRIVADA: REGISTRAR EN BITÁCORA ---
async function registrarBitacora(accion: string, tabla: string, detalle: string) {
    try {
        const supabaseServer = await getSessionClient()
        const { data: { user } } = await supabaseServer.auth.getUser()

        if (user) {
            // Usamos tu cliente global 'supabase' para insertar, o el server si prefieres
            await supabase.from('bitacora').insert({
                usuario_id: user.id,
                accion: accion,
                tabla: tabla,
                detalle: detalle
            })
        }
    } catch (error) {
        console.error("Error silencioso en bitácora:", error)
    }
}

// ==========================================
// 1. GESTIÓN DE CONTRIBUYENTES
// ==========================================

export async function guardarContribuyente(formData: FormData) {
    const id = formData.get('id') as string
    const nombre = formData.get('nombre') as string
    const telefono = formData.get('telefono') as string
    const email = formData.get('email') as string
    const rfc = formData.get('rfc') as string

    // --- CREAR (INSERT) ---
    if (!id) {
        // 1. Contpaqi
        const resContpaq = await crearClienteContpaqi({ nombre, rfc, email });
        if (!resContpaq.exito) return { success: false, message: "Error Contpaqi: " + resContpaq.error };

        // 2. Supabase
        const { error } = await supabase.from('contribuyentes').insert({
            nombre_completo: nombre, telefono, email, es_pensionado: false, rfc // Asegúrate de guardar el RFC también si lo tienes en BD
        })
        if (error) return { success: false, message: error.message }

        // 3. LOG
        await registrarBitacora('ALTA', 'contribuyentes', `Alta de contribuyente: ${nombre} (RFC: ${rfc})`)

        return { success: true, message: "Contribuyente creado y sincronizado" }
    }

    // --- EDITAR (UPDATE) ---
    else {
        const { error } = await supabase.from('contribuyentes')
            .update({ nombre_completo: nombre, telefono, email })
            .eq('id', id)

        if (error) return { success: false, message: error.message }

        // LOG
        await registrarBitacora('EDICION', 'contribuyentes', `Actualización de datos: ${nombre}`)

        return { success: true, message: "Contribuyente actualizado correctamente" }
    }
}

export async function eliminarContribuyente(id: string) {
    // Obtenemos nombre para el reporte antes de borrar
    const { data: previo } = await supabase.from('contribuyentes').select('nombre_completo').eq('id', id).single()

    const { error } = await supabase.from('contribuyentes').delete().eq('id', id)
    if (error) return { success: false, message: "No se puede eliminar: El usuario tiene predios o historial." }

    // LOG
    await registrarBitacora('BAJA', 'contribuyentes', `Se eliminó al contribuyente: ${previo?.nombre_completo || id}`)

    return { success: true, message: "Contribuyente eliminado" }
}

// ==========================================
// 2. GESTIÓN DE PREDIOS
// ==========================================

export async function guardarPredio(formData: FormData) {
    const id = formData.get('id') as string
    const propietario_id = formData.get('propietario_id') as string
    const cuenta = formData.get('cuenta') as string

    const datos = {
        propietario_id,
        cuenta_catastral: cuenta,
        calle: formData.get('calle'),
        numero_exterior: formData.get('num_ext'),
        colonia: formData.get('colonia'),
        activo: true
    }

    if (!id) {
        const { error } = await supabase.from('predios').insert({ ...datos, fecha_inicio_servicio: new Date().getFullYear() })
        if (error) return { success: false, message: error.message }

        // LOG
        await registrarBitacora('ALTA', 'predios', `Nuevo predio registrado: ${cuenta}`)

        return { success: true, message: "Predio registrado" }
    } else {
        const { error } = await supabase.from('predios').update(datos).eq('id', id)
        if (error) return { success: false, message: error.message }

        // LOG
        await registrarBitacora('EDICION', 'predios', `Actualización de predio: ${cuenta}`)

        return { success: true, message: "Predio actualizado" }
    }
}

export async function eliminarPredio(id: string) {
    const { data: previo } = await supabase.from('predios').select('cuenta_catastral').eq('id', id).single()

    const { error } = await supabase.from('predios').delete().eq('id', id)
    if (error) return { success: false, message: "Error al eliminar predio (¿Tiene pagos?)" }

    // LOG
    await registrarBitacora('BAJA', 'predios', `Eliminación de predio: ${previo?.cuenta_catastral || id}`)

    return { success: true, message: "Predio eliminado" }
}

export async function transferirPredio(predio_id: string, nuevo_propietario_id: string) {
    // 1. Verificamos que el predio exista
    const { data: predio } = await supabase.from('predios').select('id, cuenta_catastral').eq('id', predio_id).single()
    if (!predio) return { success: false, message: "El predio no existe." }

    // 2. Obtenemos nombre del nuevo dueño para el log
    const { data: nuevoDuenio } = await supabase.from('contribuyentes').select('nombre_completo').eq('id', nuevo_propietario_id).single()

    // 3. Realizamos la transferencia
    const { error } = await supabase.from('predios').update({ propietario_id: nuevo_propietario_id }).eq('id', predio_id)

    if (error) return { success: false, message: error.message }

    // LOG IMPORTANTE
    await registrarBitacora('TRASPASO', 'predios', `Predio ${predio.cuenta_catastral} transferido a: ${nuevoDuenio?.nombre_completo}`)

    return { success: true, message: `Predio ${predio.cuenta_catastral} transferido correctamente.` }
}

// ==========================================
// 3. GESTIÓN DE TARIFAS
// ==========================================
export async function crearTarifa(data: FormData) {
    // ... tu lógica existente ...
    await registrarBitacora('CONFIG', 'tarifas', 'Se crearon nuevas tarifas anuales')
    return { success: true, message: "Tarifa creada" }
}

// ==========================================
// 4. GESTIÓN DE USUARIOS (CAJEROS)
// ==========================================

export async function crearUsuarioCaja(data: FormData) {
    const email = data.get('email') as string
    const password = data.get('password') as string
    const nombre = data.get('nombre') as string
    const rol = data.get('rol') as string

    // 1. Auth Supabase
    const { data: authData, error: authError } = await supabase.auth.signUp({
        email, password, options: { data: { nombre } }
    })

    if (authError) return { success: false, message: authError.message }
    if (!authData.user) return { success: false, message: "No se pudo generar el usuario en Auth." }

    // 2. Tabla Perfiles
    const { error: perfilError } = await supabase.from('perfiles_usuarios').insert({
        id: authData.user.id,
        nombre_completo: nombre,
        rol: rol,
        activo: true
    })

    if (perfilError) return { success: false, message: perfilError.message }

    // LOG DE SEGURIDAD
    await registrarBitacora('SEGURIDAD', 'usuarios', `Se creó nuevo usuario de sistema: ${email} (${rol})`)

    return { success: true, message: "Usuario creado exitosamente." }
}

// ==========================================
// 5. EDICIÓN DE USUARIOS
// ==========================================

export async function actualizarUsuario(formData: FormData) {
    const id = formData.get('id') as string
    const nombre = formData.get('nombre') as string
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const rol = formData.get('rol') as string

    // Cliente ADMIN para Auth
    const supabaseAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        { auth: { autoRefreshToken: false, persistSession: false } }
    )

    const updates: any = { email: email }
    let detalleLog = `Actualización de usuario: ${email}`

    if (password && password.length > 0) {
        updates.password = password
        detalleLog += " (Se cambió contraseña)"
    }

    const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(id, updates)
    if (authError) return { success: false, message: "Error Auth: " + authError.message }

    const { error: perfilError } = await supabase.from('perfiles_usuarios')
        .update({ nombre_completo: nombre, rol: rol })
        .eq('id', id)

    if (perfilError) return { success: false, message: perfilError.message }

    // LOG
    await registrarBitacora('SEGURIDAD', 'usuarios', detalleLog)

    return { success: true, message: "Usuario actualizado correctamente" }
}
// En src/actions/admin.ts

// --- NUEVA FUNCIÓN CORREGIDA ---
export async function obtenerDeudoresPaginados(pagina: number = 0, limite: number = 20, busqueda: string = '') {
    const cookieStore = await cookies()

    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
            cookies: {
                getAll() { return cookieStore.getAll() },
                setAll() { }
            },
        }
    )

    const desde = pagina * limite
    const hasta = desde + limite - 1
    const anioLimite = new Date().getFullYear(); // 2026, para que sea dinámico

    // CAMBIO: Ahora consultamos la VISTA 'vista_deudores'
    let query = supabase
        .from('vista_deudores')
        .select('*', { count: 'exact' }) // Ya no necesitamos hacer join manual (!inner)
        .lt('ultimo_anio_pagado', anioLimite) // Filtramos solo deudores
        .order('ultimo_anio_pagado', { ascending: true })
        .range(desde, hasta)

    // LÓGICA DE BÚSQUEDA CORREGIDA
    if (busqueda && busqueda.trim().length > 0) {
        // Ahora sí funciona el OR porque 'nombre_propietario' y 'cuenta_catastral' están en la misma "tabla" (vista)
        query = query.or(`cuenta_catastral.ilike.%${busqueda}%,nombre_propietario.ilike.%${busqueda}%`)
    }

    const { data, count, error } = await query

    if (error) {
        console.error("Error búsqueda:", error)
        return { success: false, error: error.message }
    }

    // Mapeamos los datos para que tu tabla TopDeudores no se rompa
    // (Tu tabla espera 'contribuyentes.nombre_completo', pero la vista devuelve 'nombre_propietario')
    const dataFormateada = data?.map(d => ({
        ...d,
        contribuyentes: { nombre_completo: d.nombre_propietario } // Adaptador
    }))

    return { success: true, data: dataFormateada, total: count }
}