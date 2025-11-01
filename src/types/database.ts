export type IndustryType =
  | 'technology'
  | 'finance'
  | 'marketing'
  | 'consulting'
  | 'real_estate'
  | 'healthcare'
  | 'education'
  | 'retail'
  | 'manufacturing'
  | 'hospitality'
  | 'construction'
  | 'agriculture'
  | 'media'
  | 'legal'
  | 'other'

export type CityType =
  | 'ljubljana'
  | 'maribor'
  | 'celje'
  | 'kranj'
  | 'velenje'
  | 'koper'
  | 'novo_mesto'
  | 'ptuj'
  | 'kamnik'
  | 'trbovlje'
  | 'jesenice'
  | 'nova_gorica'
  | 'domzale'
  | 'škofja_loka'
  | 'izola'
  | 'piran'
  | 'bled'
  | 'postojna'
  | 'murska_sobota'
  | 'slovenj_gradec'

export type PostStatus = 'active' | 'confirmed' | 'completed' | 'cancelled'
export type ParticipantStatus = 'confirmed' | 'cancelled'
export type NotificationType = 'new_post' | 'new_participant' | 'new_message' | 'reservation_confirmed'

export interface Profile {
  id: string
  email: string
  full_name: string
  industry: IndustryType
  base_city: CityType
  linkedin_url?: string
  avatar_url?: string
  created_at: string
  updated_at: string
}

export interface Restaurant {
  id: string
  name: string
  city: CityType
  address: string
  phone?: string
  email?: string
  description?: string
  price_range?: string
  cuisine_type?: string
  capacity?: number
  rating?: number
  image_url?: string
  created_at: string
}

export interface Post {
  id: string
  author_id: string
  city: CityType
  meeting_date: string
  meeting_time?: string
  description?: string
  selected_restaurant_id?: string
  max_participants: number
  status: PostStatus
  reservation_email_sent: boolean
  created_at: string
  updated_at: string
}

export interface PostWithDetails extends Post {
  author: Profile
  restaurant?: Restaurant
  participants: Participant[]
  participant_count: number
}

export interface Participant {
  id: string
  post_id: string
  user_id: string
  status: ParticipantStatus
  joined_at: string
  user?: Profile
}

export interface Message {
  id: string
  post_id: string
  sender_id: string
  content: string
  created_at: string
  sender?: Profile
}

export interface Notification {
  id: string
  user_id: string
  post_id?: string
  type: NotificationType
  title: string
  message: string
  read: boolean
  created_at: string
}

// Helper constants
export const CITY_NAMES: Record<CityType, string> = {
  ljubljana: 'Ljubljana',
  maribor: 'Maribor',
  celje: 'Celje',
  kranj: 'Kranj',
  velenje: 'Velenje',
  koper: 'Koper',
  novo_mesto: 'Novo mesto',
  ptuj: 'Ptuj',
  kamnik: 'Kamnik',
  trbovlje: 'Trbovlje',
  jesenice: 'Jesenice',
  nova_gorica: 'Nova Gorica',
  domzale: 'Domžale',
  škofja_loka: 'Škofja Loka',
  izola: 'Izola',
  piran: 'Piran',
  bled: 'Bled',
  postojna: 'Postojna',
  murska_sobota: 'Murska Sobota',
  slovenj_gradec: 'Slovenj Gradec',
}

export const INDUSTRY_NAMES: Record<IndustryType, string> = {
  technology: 'Tehnologija',
  finance: 'Finance',
  marketing: 'Marketing',
  consulting: 'Svetovanje',
  real_estate: 'Nepremičnine',
  healthcare: 'Zdravstvo',
  education: 'Izobraževanje',
  retail: 'Trgovina',
  manufacturing: 'Proizvodnja',
  hospitality: 'Gostinstvo',
  construction: 'Gradbeništvo',
  agriculture: 'Kmetijstvo',
  media: 'Mediji',
  legal: 'Pravno',
  other: 'Drugo',
}

// Slovenia city coordinates for map
export const CITY_COORDINATES: Record<CityType, { lat: number; lng: number }> = {
  ljubljana: { lat: 46.0569, lng: 14.5058 },
  maribor: { lat: 46.5547, lng: 15.6467 },
  celje: { lat: 46.2361, lng: 15.2675 },
  kranj: { lat: 46.2389, lng: 14.3553 },
  velenje: { lat: 46.3594, lng: 15.1117 },
  koper: { lat: 45.5483, lng: 13.7306 },
  novo_mesto: { lat: 45.8011, lng: 15.1697 },
  ptuj: { lat: 46.4203, lng: 15.8697 },
  kamnik: { lat: 46.2256, lng: 14.6072 },
  trbovlje: { lat: 46.1547, lng: 15.0472 },
  jesenice: { lat: 46.4333, lng: 14.0667 },
  nova_gorica: { lat: 45.9556, lng: 13.6475 },
  domzale: { lat: 46.1381, lng: 14.5956 },
  škofja_loka: { lat: 46.1669, lng: 14.3053 },
  izola: { lat: 45.5364, lng: 13.6642 },
  piran: { lat: 45.5286, lng: 13.5681 },
  bled: { lat: 46.3683, lng: 14.1144 },
  postojna: { lat: 45.7747, lng: 14.2136 },
  murska_sobota: { lat: 46.6608, lng: 16.1664 },
  slovenj_gradec: { lat: 46.5117, lng: 15.0797 },
}
