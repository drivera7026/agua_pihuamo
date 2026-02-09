'use client'

import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
    PieChart, Pie, Cell
} from 'recharts';
import { AlertTriangle, TrendingUp } from 'lucide-react';
// 1. IMPORTAMOS TU NUEVA TABLA INTELIGENTE
import TopDeudores from '@/components/admin/TopDeudores';

const MAPA_COLORES: { [key: string]: string } = {
    'Al Corriente': '#22c55e',            // Verde
    'Rezago (1-2 años)': '#eab308',       // Amarillo
    'Moroso Grave (+3 años)': '#ef4444'   // Rojo
};
const COLOR_DEFAULT = '#94a3b8';

// Nota: Ya no necesitamos 'topMorosos' en los props porque TopDeudores busca sus propios datos
export default function DashboardCharts({ dataPadron, dataIngresos }: any) {
    return (
        <div className="space-y-6">

            {/* SECCIÓN DE GRÁFICAS (Se queda igual, se ve muy bien) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* GRÁFICA 1: ESTATUS DEL PADRÓN */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="text-lg font-bold text-slate-700 mb-4 flex items-center gap-2">
                        <AlertTriangle className="w-5 h-5 text-orange-500" /> Composición de la Deuda
                    </h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={dataPadron}
                                    cx="50%"
                                    cy="50%"
                                    labelLine={false}
                                    label={({ percent }: any) => `${((percent || 0) * 100).toFixed(0)}%`}
                                    outerRadius={80}
                                    fill="#8884d8"
                                    dataKey="cantidad_predios"
                                    nameKey="estatus"
                                >
                                    {dataPadron.map((entry: any, index: number) => (
                                        <Cell
                                            key={`cell-${index}`}
                                            fill={MAPA_COLORES[entry.estatus] || COLOR_DEFAULT}
                                        />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value: any, name: any, props: any) => [
                                    `${value} Predios`,
                                    props?.payload?.estatus || 'Desconocido'
                                ]} />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* GRÁFICA 2: INGRESOS */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="text-lg font-bold text-slate-700 mb-4 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5 text-blue-500" /> Recaudación por Método
                    </h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={dataIngresos}>
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis dataKey="metodo_pago" />
                                <YAxis />
                                <Tooltip formatter={(value: any) => [`$${(value || 0).toLocaleString()}`, 'Monto']} />
                                <Legend />
                                <Bar dataKey="total" fill="#3b82f6" name="Ingresos ($)" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* AQUÍ ESTÁ EL CAMBIO MAGISTRAL */}
            {/* Quitamos la tabla manual y ponemos el componente inteligente */}
            <div className="mt-8">
                <TopDeudores />
            </div>

        </div>
    )
}