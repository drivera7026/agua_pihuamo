'use server'

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { revalidatePath } from "next/cache";

export async function suspenderPredio(formData: FormData) {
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

    // 0. OBTENER USUARIO (OBLIGATORIO PARA LA COLUMNA usuario_id)
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return { success: false, message: "No hay sesión de usuario activa." }
    }

    // 1. Obtener datos
    const predioId = formData.get('predio_id') as string;
    const motivo = formData.get('motivo') as string;
    const archivo = formData.get('documento') as File;

    if (!predioId || !motivo) {
        return { success: false, message: "Faltan datos obligatorios." };
    }

    let urlPublica = null;

    // 2. Subir Archivo
    if (archivo && archivo.size > 0) {
        try {
            const fileExt = archivo.name.split('.').pop();
            const fileName = `suspension-${predioId}-${Date.now()}.${fileExt}`;
            const filePath = `suspensiones/${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from('documentos')
                .upload(filePath, archivo);

            if (uploadError) {
                console.error("Error subiendo archivo:", uploadError);
                return { success: false, message: "Error al subir documento: " + uploadError.message };
            }

            const { data: urlData } = supabase.storage
                .from('documentos')
                .getPublicUrl(filePath);

            urlPublica = urlData.publicUrl;

        } catch (error) {
            return { success: false, message: "Error procesando archivo." };
        }
    }

    // 3. Guardar en BD
    // Primero desactivamos el predio
    const { error: updateError } = await supabase.from('predios')
        .update({ estado_servicio: 'SUSPENDIDO', activo: false })
        .eq('id', predioId);

    if (updateError) return { success: false, message: "Error actualizando predio: " + updateError.message };

    // Registramos la suspensión
    const { error: insertError } = await supabase.from('suspensiones').insert({
        predio_id: predioId,
        motivo: motivo,
        fecha_inicio: new Date().toISOString(),
        activo: true,
        url_documento: urlPublica,

        // --- AQUÍ ESTABA EL ERROR ---
        usuario_id: user.id // Ahora sí enviamos quién hizo el movimiento
        // ----------------------------
    });

    if (insertError) {
        console.error("Error REAL de Supabase:", insertError);
        // Si falla el insert de la suspensión, deberíamos revertir el cambio del predio (opcional, pero recomendado)
        await supabase.from('predios').update({ estado_servicio: 'ACTIVO', activo: true }).eq('id', predioId);
        return { success: false, message: "Error BD: " + insertError.message };
    }

    revalidatePath('/');
    return { success: true, message: "Servicio suspendido correctamente." };
}

export async function reactivarPredio(predioId: string) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        { cookies: { getAll() { return cookieStore.getAll() }, setAll(c) { c.forEach(({ name, value, options }) => cookieStore.set(name, value, options)) } } }
    )

    // 1. Reactivar Predio
    const { error: predioError } = await supabase.from('predios')
        .update({ estado_servicio: 'ACTIVO', activo: true })
        .eq('id', predioId);

    if (predioError) return { success: false, message: predioError.message };

    // 2. Cerrar la suspensión
    await supabase.from('suspensiones')
        .update({ fecha_fin: new Date().toISOString(), activo: false })
        .eq('predio_id', predioId)
        .eq('activo', true);

    revalidatePath('/');
    return { success: true, message: "Servicio reactivado." };
}