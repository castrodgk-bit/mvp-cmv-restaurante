export interface Establishment {
  id: string
  name: string
  cmv_target: number
  created_at: string
}

export interface CMVRecord {
  id: string
  establishment_id: string
  date: string
  revenue: number
  purchases: number
  cmv: number
  deviation: number
  status: 'Dentro da Meta' | 'Acima da Meta' | 'Abaixo da Meta'
  created_at: string
}

export interface CMVCalculationRequest {
  establishmentId: string
  date: string
  revenue: number
  purchases: number
}

export interface CMVCalculationResponse {
  establishmentName: string
  cmv: number
  cmvTarget: number
  deviation: number
  status: 'Dentro da Meta' | 'Acima da Meta' | 'Abaixo da Meta'
}
