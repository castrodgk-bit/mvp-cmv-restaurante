import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { CMVCalculationRequest, CMVCalculationResponse } from '@/lib/types'

export async function POST(request: NextRequest) {
  try {
    const body: CMVCalculationRequest = await request.json()
    const { establishmentId, date, revenue, purchases } = body

    // Validação básica
    if (!establishmentId || !date || revenue === undefined || purchases === undefined) {
      return NextResponse.json(
        { error: 'Dados incompletos' },
        { status: 400 }
      )
    }

    // Buscar estabelecimento
    const { data: establishment, error: estError } = await supabase
      .from('establishments')
      .select('*')
      .eq('id', establishmentId)
      .single()

    if (estError || !establishment) {
      return NextResponse.json(
        { error: 'Estabelecimento não encontrado' },
        { status: 404 }
      )
    }

    // Calcular CMV
    const cmv = revenue > 0 ? (purchases / revenue) * 100 : 0
    const deviation = cmv - establishment.cmv_target

    // Determinar status
    let status: 'Dentro da Meta' | 'Acima da Meta' | 'Abaixo da Meta'
    if (Math.abs(deviation) <= 2) {
      status = 'Dentro da Meta'
    } else if (deviation > 0) {
      status = 'Acima da Meta'
    } else {
      status = 'Abaixo da Meta'
    }

    // Salvar registro
    const { error: insertError } = await supabase
      .from('cmv_records')
      .insert({
        establishment_id: establishmentId,
        date,
        revenue,
        purchases,
        cmv: parseFloat(cmv.toFixed(2)),
        deviation: parseFloat(deviation.toFixed(2)),
        status
      })

    if (insertError) {
      console.error('Erro ao salvar registro:', insertError)
      return NextResponse.json(
        { error: 'Erro ao salvar registro' },
        { status: 500 }
      )
    }

    // Retornar resultado
    const response: CMVCalculationResponse = {
      establishmentName: establishment.name,
      cmv: parseFloat(cmv.toFixed(2)),
      cmvTarget: establishment.cmv_target,
      deviation: parseFloat(deviation.toFixed(2)),
      status
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Erro no cálculo de CMV:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}
