'use client'

import { createClient } from '@/lib/supabase/client'
import { CITY_NAMES, INDUSTRY_NAMES, type CityType, type IndustryType } from '@/types/database'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'

export default function ProfileSetup() {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [user, setUser] = useState<any>(null)

  const [formData, setFormData] = useState({
    full_name: '',
    industry: '' as IndustryType,
    base_city: '' as CityType,
    linkedin_url: '',
  })

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/auth/login')
        return
      }
      setUser(user)
      setFormData(prev => ({
        ...prev,
        full_name: user.user_metadata.full_name || user.user_metadata.name || '',
      }))
    }
    getUser()
  }, [router, supabase])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.full_name || !formData.industry || !formData.base_city) {
      alert('Prosim izpolnite vsa obvezna polja')
      return
    }

    setLoading(true)

    try {
      const { error } = await supabase.from('profiles').insert({
        id: user.id,
        email: user.email!,
        full_name: formData.full_name,
        industry: formData.industry,
        base_city: formData.base_city,
        linkedin_url: formData.linkedin_url || null,
        avatar_url: user.user_metadata.avatar_url || null,
      })

      if (error) {
        console.error('Error creating profile:', error)
        alert('Napaka pri ustvarjanju profila: ' + error.message)
        return
      }

      router.push('/dashboard')
    } catch (error) {
      console.error('Error:', error)
      alert('Napaka pri ustvarjanju profila')
    } finally {
      setLoading(false)
    }
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg">Nalaganje...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="max-w-2xl mx-auto pt-10">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl p-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Dobrodošli!
          </h1>
          <p className="text-gray-600 dark:text-gray-300 mb-8">
            Še zadnji korak - nastavite svoj profil
          </p>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                Polno ime *
              </label>
              <input
                type="text"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Janez Novak"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                Panoga *
              </label>
              <select
                value={formData.industry}
                onChange={(e) => setFormData({ ...formData, industry: e.target.value as IndustryType })}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Izberite panogo</option>
                {Object.entries(INDUSTRY_NAMES).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                Osnovna lokacija *
              </label>
              <select
                value={formData.base_city}
                onChange={(e) => setFormData({ ...formData, base_city: e.target.value as CityType })}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
              >
                <option value="">Izberite mesto</option>
                {Object.entries(CITY_NAMES).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Boste prejemali obvestila o dogodkih v tem mestu
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-900 dark:text-white mb-2">
                LinkedIn profil (opcijsko)
              </label>
              <input
                type="url"
                value={formData.linkedin_url}
                onChange={(e) => setFormData({ ...formData, linkedin_url: e.target.value })}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="https://www.linkedin.com/in/username"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Ustvarjanje profila...' : 'Ustvari profil'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
