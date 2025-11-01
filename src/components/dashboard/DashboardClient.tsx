'use client'

import { createClient } from '@/lib/supabase/client'
import type { Notification, PostWithDetails, Profile, Restaurant } from '@/types/database'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import CreatePostModal from './CreatePostModal'
import PostCard from './PostCard'
import NotificationPanel from './NotificationPanel'
import { CITY_NAMES, type CityType } from '@/types/database'

interface DashboardClientProps {
  profile: Profile
  initialPosts: PostWithDetails[]
  restaurants: Restaurant[]
  initialNotifications: Notification[]
}

export default function DashboardClient({
  profile,
  initialPosts,
  restaurants,
  initialNotifications,
}: DashboardClientProps) {
  const router = useRouter()
  const supabase = createClient()
  const [posts, setPosts] = useState<PostWithDetails[]>(initialPosts)
  const [notifications, setNotifications] = useState<Notification[]>(initialNotifications)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showNotifications, setShowNotifications] = useState(false)
  const [selectedCity, setSelectedCity] = useState<CityType | 'all'>('all')

  // Real-time subscriptions
  useEffect(() => {
    // Subscribe to new posts
    const postsChannel = supabase
      .channel('posts-changes')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'posts' },
        async (payload) => {
          // Fetch the full post with relations
          const { data: newPost } = await supabase
            .from('posts')
            .select(`
              *,
              author:profiles!posts_author_id_fkey(*),
              restaurant:restaurants(*),
              participants(*, user:profiles(*))
            `)
            .eq('id', payload.new.id)
            .single()

          if (newPost) {
            setPosts((prev) => [newPost as PostWithDetails, ...prev])
          }
        }
      )
      .subscribe()

    // Subscribe to new participants
    const participantsChannel = supabase
      .channel('participants-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'participants' },
        async () => {
          // Refresh posts to get updated participant counts
          const { data: updatedPosts } = await supabase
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

          if (updatedPosts) {
            setPosts(updatedPosts as PostWithDetails[])
          }
        }
      )
      .subscribe()

    // Subscribe to notifications
    const notificationsChannel = supabase
      .channel('notifications-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${profile.id}`,
        },
        (payload) => {
          setNotifications((prev) => [payload.new as Notification, ...prev])
        }
      )
      .subscribe()

    return () => {
      postsChannel.unsubscribe()
      participantsChannel.unsubscribe()
      notificationsChannel.unsubscribe()
    }
  }, [supabase, profile.id])

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/auth/login')
  }

  const handlePostCreated = (newPost: PostWithDetails) => {
    setPosts((prev) => [newPost, ...prev])
    setShowCreateModal(false)
  }

  const handleJoinPost = async (postId: string) => {
    const { error } = await supabase.from('participants').insert({
      post_id: postId,
      user_id: profile.id,
    })

    if (error) {
      console.error('Error joining post:', error)
      alert('Napaka pri pridružitvi: ' + error.message)
    }
  }

  const handleLeavePost = async (postId: string) => {
    const { error } = await supabase
      .from('participants')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', profile.id)

    if (error) {
      console.error('Error leaving post:', error)
      alert('Napaka pri odjavi: ' + error.message)
    }
  }

  const filteredPosts =
    selectedCity === 'all'
      ? posts
      : posts.filter((post) => post.city === selectedCity)

  const unreadCount = notifications.filter((n) => !n.read).length

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <header className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Podjetnik Connect
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Pozdravljen, {profile.full_name}!
              </p>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                  />
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute top-0 right-0 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              <button
                onClick={handleSignOut}
                className="px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Odjava
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Posts Feed */}
          <div className="lg:col-span-2 space-y-6">
            {/* Create Post Button */}
            <button
              onClick={() => setShowCreateModal(true)}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-xl transition-colors duration-200 flex items-center justify-center gap-2"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Nova objava
            </button>

            {/* City Filter */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Filtriraj po mestu:
              </label>
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value as CityType | 'all')}
                className="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Vsa mesta</option>
                {Object.entries(CITY_NAMES).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            {/* Posts */}
            <div className="space-y-4">
              {filteredPosts.length === 0 ? (
                <div className="bg-white dark:bg-gray-800 rounded-xl p-8 shadow-sm text-center">
                  <p className="text-gray-600 dark:text-gray-400">
                    Trenutno ni aktivnih objav za izbrano mesto.
                  </p>
                </div>
              ) : (
                filteredPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    currentUserId={profile.id}
                    onJoin={handleJoinPost}
                    onLeave={handleLeavePost}
                  />
                ))
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Profile Card */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
                Tvoj profil
              </h3>
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Osnovna lokacija:</span>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {CITY_NAMES[profile.base_city]}
                  </p>
                </div>
                <div>
                  <span className="text-gray-600 dark:text-gray-400">Panoga:</span>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {profile.industry}
                  </p>
                </div>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">
                Statistika
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 dark:text-gray-400">Aktivne objave:</span>
                  <span className="font-bold text-blue-600">{posts.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-600 dark:text-gray-400">V tvojem mestu:</span>
                  <span className="font-bold text-blue-600">
                    {posts.filter((p) => p.city === profile.base_city).length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Modals */}
      {showCreateModal && (
        <CreatePostModal
          profile={profile}
          restaurants={restaurants}
          onClose={() => setShowCreateModal(false)}
          onPostCreated={handlePostCreated}
        />
      )}

      {showNotifications && (
        <NotificationPanel
          notifications={notifications}
          onClose={() => setShowNotifications(false)}
          onMarkAsRead={(id) => {
            setNotifications((prev) =>
              prev.map((n) => (n.id === id ? { ...n, read: true } : n))
            )
          }}
        />
      )}
    </div>
  )
}
