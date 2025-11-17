import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const establishmentId = searchParams.get('establishmentId')

    if (!establishmentId) {
      return NextResponse.json(
        { error: 'ID do estabelecimento é obrigatório' },
        { status: 400 }
      )
    }

    // Buscar últimos 30 registros
    const { data: records, error } = await supabase
      .from('cmv_records')
      .select('*')
      .eq('establishment_id', establishmentId)
      .order('date', { ascending: false })
      .limit(30)

    if (error) {
      console.error('Erro ao buscar registros:', error)
      return NextResponse.json(
        { error: 'Erro ao buscar registros' },
        { status: 500 }
      )
    }

    return NextResponse.json(records || [])
  } catch (error) {
    console.error('Erro ao listar CMV:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}
