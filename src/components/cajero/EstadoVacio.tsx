import { Search, UserPlus, HelpCircle, FileText } from 'lucide-react'
import Link from 'next/link'

export default function EstadoVacio() {
    return (
        <div className="mt-8 text-center animate-in fade-in slide-in-from-bottom-4 duration-700">

            {/* ILUSTRACIÓN / MENSAJE PRINCIPAL */}
            <div className="bg-blue-50 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
                <Search className="w-10 h-10 text-blue-300" />
            </div>

            <h2 className="text-2xl font-bold text-slate-700 mb-2">
                Sistema Listo para Cobro
            </h2>
            <p className="text-slate-500 max-w-md mx-auto mb-10">
                Utiliza la barra superior para buscar por <strong>Nombre</strong>, <strong>Cuenta Catastral</strong> o <strong>Calle</strong>.
            </p>

            {/* TARJETAS DE ACCESO RÁPIDO */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto">

                <Link href="/admin/altas" className="group bg-white p-6 rounded-xl border border-slate-200 shadow-sm hover:shadow-md hover:border-blue-300 transition-all text-left">
                    <div className="bg-blue-100 w-10 h-10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-colors text-blue-600">
                        <UserPlus className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-slate-700 mb-1">Nuevo Contribuyente</h3>
                    <p className="text-xs text-slate-400">Registrar personas o predios nuevos.</p>
                </Link>

                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm opacity-60 cursor-not-allowed text-left">
                    <div className="bg-purple-100 w-10 h-10 rounded-lg flex items-center justify-center mb-4 text-purple-600">
                        <FileText className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-slate-700 mb-1">Reportes Diarios</h3>
                    <p className="text-xs text-slate-400">Consultar historial de días anteriores.</p>
                </div>

                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm opacity-60 cursor-not-allowed text-left">
                    <div className="bg-emerald-100 w-10 h-10 rounded-lg flex items-center justify-center mb-4 text-emerald-600">
                        <HelpCircle className="w-5 h-5" />
                    </div>
                    <h3 className="font-bold text-slate-700 mb-1">Ayuda / Soporte</h3>
                    <p className="text-xs text-slate-400">Contactar a sistemas.</p>
                </div>

            </div>
        </div>
    )
}