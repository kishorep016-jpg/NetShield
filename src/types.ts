export type RiskClass = 'Low Risk' | 'Caution' | 'Suspicious' | 'High Risk' | 'Critical Risk'

export interface Evidence {
  label: string
  detail: string
  snippet?: string
  severity: 'info' | 'warning' | 'critical'
}

export interface ScanResult {
  id: string
  type: 'message' | 'url' | 'app'
  title: string
  inputPreview: string
  score: number
  classification: RiskClass
  categories: string[]
  evidence: Evidence[]
  recommendations: string[]
  limitations: string[]
  confidence: 'Low' | 'Medium' | 'High'
  createdAt: string
  digitalArrestProbability?: number
}

export interface AppFormData {
  name: string
  packageName: string
  source: string
  officialStore: 'yes' | 'no' | 'unknown'
  publisher: string
  permissions: string[]
  description: string
}
