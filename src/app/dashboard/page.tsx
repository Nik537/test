import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import DashboardClient from '@/components/dashboard/DashboardClient'

export default async function DashboardPage() {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Get user profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) {
    redirect('/profile/setup')
  }

  // Get posts with details
  const { data: posts } = await supabase
    .from('posts')
    .select(`
      *,
      author:profiles!posts_author_id_fkey(*),
      restaurant:restaurants(*),
      participants(*, user:profiles(*))
    `)
    .eq('status', 'active')
    .order('meeting_date', { ascending: true })
    .order('created_at', { ascending: false })

  // Get restaurants
  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('*')
    .order('city', { ascending: true })
    .order('name', { ascending: true })

  // Get user's notifications
  const { data: notifications } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', user.id)
    .eq('read', false)
    .order('created_at', { ascending: false })
    .limit(10)

  return (
    <DashboardClient
      profile={profile}
      initialPosts={posts || []}
      restaurants={restaurants || []}
      initialNotifications={notifications || []}
    />
  )
}
