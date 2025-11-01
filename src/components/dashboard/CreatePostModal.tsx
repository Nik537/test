'use client'

import { createClient } from '@/lib/supabase/client'
import type { CityType, PostWithDetails, Profile, Restaurant } from '@/types/database'
import { CITY_NAMES } from '@/types/database'
import { useState } from 'react'

interface CreatePostModalProps {
  profile: Profile
  restaurants: Restaurant[]
  onClose: () => void
  onPostCreated: (post: PostWithDetails) => void
}

export default function CreatePostModal({
  profile,
  restaurants,
  onClose,
  onPostCreated,
}: CreatePostModalProps) {
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    city: profile.base_city as CityType,
    meeting_date: '',
    meeting_time: '',
    description: '',
    selected_restaurant_id: '',
    max_participants: 10,
  })

  const cityRestaurants = restaurants.filter((r) => r.city === formData.city)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.city || !formData.meeting_date) {
      alert('Prosim izpolnite obvezna polja')
      return
    }

    setLoading(true)

    try {
      const { data: newPost, error } = await supabase
        .from('posts')
        .insert({
          author_id: profile.id,
          city: formData.city,
          meeting_date: formData.meeting_date,
          meeting_time: formData.meeting_time || null,
          description: formData.description || null,
          selected_restaurant_id: formData.selected_restaurant_id || null,
          max_participants: formData.max_participants,
        })
        .select(`
          *,
          author:profiles!posts_author_id_fkey(*),
          restaurant:restaurants(*),
          participants(*, user:profiles(*))
        `)
        .single()

      if (error) {
        console.error('Error creating post:', error)
        alert('Napaka pri ustvarjanju objave: ' + error.message)
        return
      }

      onPostCreated(newPost as PostWithDetails)
    } catch (error) {
      console.error('Error:', error)
      alert('Napaka pri ustvarjanju objave')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
              Nova objava
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
              Mesto *
            </label>
            <select
              value={formData.city}
              onChange={(e) =>
                setFormData({ ...formData, city: e.target.value as CityType, selected_restaurant_id: '' })
              }
              className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            >
              {Object.entries(CITY_NAMES).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                Datum *
              </label>
              <input
                type="date"
                value={formData.meeting_date}
                onChange={(e) => setFormData({ ...formData, meeting_date: e.target.value })}
                min={new Date().toISOString().split('T')[0]}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                Čas (opcijsko)
              </label>
              <input
                type="time"
                value={formData.meeting_time}
                onChange={(e) => setFormData({ ...formData, meeting_time: e.target.value })}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
              Gostilna (opcijsko)
            </label>
            <select
              value={formData.selected_restaurant_id}
              onChange={(e) =>
                setFormData({ ...formData, selected_restaurant_id: e.target.value })
              }
              className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">Izberi gostilno</option>
              {cityRestaurants.map((restaurant) => (
                <option key={restaurant.id} value={restaurant.id}>
                  {restaurant.name} {restaurant.price_range && `- ${restaurant.price_range}`}
                </option>
              ))}
            </select>
            {cityRestaurants.length === 0 && (
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Za izbrano mesto ni na voljo gostilnic v bazi
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
              Opis (opcijsko)
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              rows={3}
              placeholder="Kratek opis srečanja..."
              className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
              Maksimalno število udeležencev
            </label>
            <input
              type="number"
              value={formData.max_participants}
              onChange={(e) =>
                setFormData({ ...formData, max_participants: parseInt(e.target.value) })
              }
              min={2}
              max={50}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg font-medium transition-colors"
            >
              Prekliči
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-3 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Objavljanje...' : 'Objavi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
