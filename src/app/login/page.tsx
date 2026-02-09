// src/app/login/page.tsx
'use client'

import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { Loader2, KeyRound, Mail } from 'lucide-react'

export default function LoginPage() {
    const router = useRouter()
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault()
        setLoading(true)

        // 1. Iniciar sesión en Supabase Auth
        const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
            email,
            password,
        })

        if (authError) {
            alert("Error: " + authError.message)
            setLoading(false)
            return
        }

        // 2. Verificar Rol en nuestra tabla 'perfiles_usuarios'
        if (authData.user) {
            const { data: perfil } = await supabase
                .from('perfiles_usuarios')
                .select('rol')
                .eq('id', authData.user.id)
                .single()

            // 3. Redireccionar según el rol
            if (perfil?.rol === 'admin') {
                router.push('/admin') // El jefe va al dashboard
            } else {
                router.push('/') // El cajero va a cobrar
            }
        }
    }

    return (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-md p-8 rounded-2xl shadow-2xl">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-blue-900">Agua Pihuamo</h1>
                    <p className="text-slate-500">Acceso al Sistema</p>
                </div>

                <form onSubmit={handleLogin} className="space-y-6">
                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Correo Electrónico</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-3 text-slate-400 w-5 h-5" />
                            <input
                                type="email"
                                required
                                className="w-full pl-10 p-3 border rounded-lg  text-blue-950 focus:ring-2 focus:ring-blue-500 outline-none"
                                placeholder="usuario@pihuamo.gob.mx"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-bold text-slate-700 mb-2">Contraseña</label>
                        <div className="relative">
                            <KeyRound className="absolute left-3 top-3 text-slate-400 w-5 h-5" />
                            <input
                                type="password"
                                required
                                className="w-full pl-10 p-3 border text-blue-950 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                                placeholder="••••••••"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-blue-900 text-white py-3 rounded-lg font-bold hover:bg-blue-800 transition flex justify-center gap-2"
                    >
                        {loading ? <Loader2 className="animate-spin" /> : 'INICIAR SESIÓN'}
                    </button>
                </form>
            </div>
        </div>
    )
}