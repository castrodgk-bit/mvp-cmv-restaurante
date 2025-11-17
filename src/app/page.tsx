'use client'

import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { Establishment, CMVRecord, CMVCalculationResponse } from '@/lib/types'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Calculator, TrendingUp, Building2 } from 'lucide-react'

export default function CMVDiario() {
  // Estados
  const [step, setStep] = useState<'onboarding' | 'main'>('onboarding')
  const [establishments, setEstablishments] = useState<Establishment[]>([])
  const [selectedEstablishment, setSelectedEstablishment] = useState<string>('')
  const [records, setRecords] = useState<CMVRecord[]>([])
  const [result, setResult] = useState<CMVCalculationResponse | null>(null)
  const [loading, setLoading] = useState(false)

  // Form states
  const [newEstablishmentName, setNewEstablishmentName] = useState('')
  const [newCMVTarget, setNewCMVTarget] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [revenue, setRevenue] = useState('')
  const [purchases, setPurchases] = useState('')

  // Carregar estabelecimentos
  useEffect(() => {
    loadEstablishments()
  }, [])

  // Carregar registros quando selecionar estabelecimento
  useEffect(() => {
    if (selectedEstablishment) {
      loadRecords()
    }
  }, [selectedEstablishment])

  const loadEstablishments = async () => {
    const { data, error } = await supabase
      .from('establishments')
      .select('*')
      .order('created_at', { ascending: false })

    if (!error && data && data.length > 0) {
      setEstablishments(data)
      setSelectedEstablishment(data[0].id)
      setStep('main')
    }
  }

  const loadRecords = async () => {
    if (!selectedEstablishment) return

    const response = await fetch(`/api/listCMV?establishmentId=${selectedEstablishment}`)
    if (response.ok) {
      const data = await response.json()
      setRecords(data)
    }
  }

  const handleCreateEstablishment = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const { data, error } = await supabase
      .from('establishments')
      .insert({
        name: newEstablishmentName,
        cmv_target: parseFloat(newCMVTarget)
      })
      .select()
      .single()

    if (!error && data) {
      setEstablishments([data])
      setSelectedEstablishment(data.id)
      setStep('main')
    }

    setLoading(false)
  }

  const handleCalculateCMV = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setResult(null)

    const response = await fetch('/api/calculateCMV', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        establishmentId: selectedEstablishment,
        date,
        revenue: parseFloat(revenue),
        purchases: parseFloat(purchases)
      })
    })

    if (response.ok) {
      const data = await response.json()
      setResult(data)
      loadRecords()
      setRevenue('')
      setPurchases('')
    }

    setLoading(false)
  }

  // Preparar dados para o gráfico
  const chartData = records
    .slice()
    .reverse()
    .map(record => ({
      date: new Date(record.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
      CMV: record.cmv,
      Meta: establishments.find(e => e.id === selectedEstablishment)?.cmv_target || 0
    }))

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Dentro da Meta':
        return 'text-blue-600'
      case 'Acima da Meta':
        return 'text-red-600'
      case 'Abaixo da Meta':
        return 'text-green-600'
      default:
        return 'text-gray-600'
    }
  }

  // Onboarding
  if (step === 'onboarding') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 rounded-2xl mb-4">
              <Calculator className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-black mb-2">CMV Diário</h1>
            <p className="text-gray-600">Controle seu Custo de Mercadoria Vendida</p>
          </div>

          <form onSubmit={handleCreateEstablishment} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-black mb-2">
                Nome do Restaurante
              </label>
              <input
                type="text"
                value={newEstablishmentName}
                onChange={(e) => setNewEstablishmentName(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-black focus:border-blue-600 focus:outline-none text-lg"
                placeholder="Ex: Restaurante Sabor"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-black mb-2">
                Meta de CMV (%)
              </label>
              <input
                type="number"
                step="0.01"
                value={newCMVTarget}
                onChange={(e) => setNewCMVTarget(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-black focus:border-blue-600 focus:outline-none text-lg"
                placeholder="Ex: 30.00"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-4 rounded-xl font-semibold text-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Criando...' : 'Começar'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // Tela principal
  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-black text-white p-6">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center gap-3 mb-4">
            <Calculator className="w-8 h-8" />
            <h1 className="text-2xl font-bold">CMV Diário</h1>
          </div>
          
          <select
            value={selectedEstablishment}
            onChange={(e) => setSelectedEstablishment(e.target.value)}
            className="w-full px-4 py-3 bg-white text-black rounded-xl font-medium text-lg"
          >
            {establishments.map(est => (
              <option key={est.id} value={est.id}>{est.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 sm:p-6 space-y-6">
        {/* Formulário de Cálculo */}
        <div className="bg-white border-2 border-black rounded-2xl p-6">
          <h2 className="text-xl font-bold text-black mb-4 flex items-center gap-2">
            <TrendingUp className="w-6 h-6" />
            Calcular CMV
          </h2>

          <form onSubmit={handleCalculateCMV} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-black mb-2">Data</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-black focus:border-blue-600 focus:outline-none"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-black mb-2">Total Vendido (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={revenue}
                  onChange={(e) => setRevenue(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-black focus:border-blue-600 focus:outline-none"
                  placeholder="0.00"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-black mb-2">Total Gasto (R$)</label>
                <input
                  type="number"
                  step="0.01"
                  value={purchases}
                  onChange={(e) => setPurchases(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-black focus:border-blue-600 focus:outline-none"
                  placeholder="0.00"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-4 rounded-xl font-semibold text-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Calculando...' : 'Calcular CMV'}
            </button>
          </form>
        </div>

        {/* Resultado */}
        {result && (
          <div className="bg-blue-50 border-2 border-blue-600 rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-4">
              <Building2 className="w-6 h-6 text-blue-600" />
              <h3 className="text-lg font-semibold text-black">{result.establishmentName}</h3>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-1">CMV Calculado</p>
                <p className="text-4xl font-bold text-blue-600">{result.cmv.toFixed(2)}%</p>
              </div>
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-1">Meta</p>
                <p className="text-2xl font-bold text-black">{result.cmvTarget.toFixed(2)}%</p>
              </div>
            </div>

            <div className="text-center pt-4 border-t-2 border-blue-200">
              <p className="text-sm text-gray-600 mb-1">Desvio</p>
              <p className="text-xl font-bold text-black mb-2">
                {result.deviation > 0 ? '+' : ''}{result.deviation.toFixed(2)}%
              </p>
              <p className={`text-lg font-semibold ${getStatusColor(result.status)}`}>
                {result.status}
              </p>
            </div>
          </div>
        )}

        {/* Gráfico */}
        {chartData.length > 0 && (
          <div className="bg-white border-2 border-black rounded-2xl p-6">
            <h2 className="text-xl font-bold text-black mb-4">Evolução do CMV</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="CMV" stroke="#2563eb" strokeWidth={2} />
                  <Line type="monotone" dataKey="Meta" stroke="#000000" strokeWidth={2} strokeDasharray="5 5" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Histórico */}
        <div className="bg-white border-2 border-black rounded-2xl p-6">
          <h2 className="text-xl font-bold text-black mb-4">Histórico (Últimos 30 Registros)</h2>
          
          {records.length === 0 ? (
            <p className="text-gray-600 text-center py-8">Nenhum registro encontrado</p>
          ) : (
            <div className="space-y-3">
              {records.map(record => (
                <div key={record.id} className="border-2 border-gray-200 rounded-xl p-4">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-semibold text-black">
                        {new Date(record.date).toLocaleDateString('pt-BR')}
                      </p>
                      <p className="text-sm text-gray-600">
                        Receita: R$ {record.revenue.toFixed(2)} | Compras: R$ {record.purchases.toFixed(2)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-blue-600">{record.cmv.toFixed(2)}%</p>
                      <p className={`text-sm font-semibold ${getStatusColor(record.status)}`}>
                        {record.status}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
