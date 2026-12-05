export interface Notice {
  id: number
  key: string
  isRead: boolean
  link: string
}
export interface NotificationApi {
  list(): Promise<Notice[]>
  read(id?: number): Promise<Notice[]>
  remove(id: number): Promise<Notice[]>
  clear(): Promise<Notice[]>
}
