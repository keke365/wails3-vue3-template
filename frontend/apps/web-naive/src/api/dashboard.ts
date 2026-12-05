export interface DashboardData {
  metrics: { key: string; value: number; change: string }[]
  trend: number[]
  activities: { key: string; time: string }[]
}
export interface DashboardApi {
  load(): Promise<DashboardData>
}
