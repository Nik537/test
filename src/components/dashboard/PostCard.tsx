'use client'

import type { PostWithDetails } from '@/types/database'
import { CITY_NAMES, INDUSTRY_NAMES } from '@/types/database'
import { format } from 'date-fns'
import { sl } from 'date-fns/locale'

interface PostCardProps {
  post: PostWithDetails
  currentUserId: string
  onJoin: (postId: string) => void
  onLeave: (postId: string) => void
}

export default function PostCard({ post, currentUserId, onJoin, onLeave }: PostCardProps) {
  const isAuthor = post.author_id === currentUserId
  const isParticipant = post.participants?.some((p) => p.user_id === currentUserId)
  const participantCount = post.participants?.filter((p) => p.status === 'confirmed').length || 0

  const meetingDate = new Date(post.meeting_date)
  const formattedDate = format(meetingDate, 'EEEE, d. MMMM yyyy', { locale: sl })

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold">
            {post.author.full_name.charAt(0)}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">
              {post.author.full_name}
            </h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {INDUSTRY_NAMES[post.author.industry]}
            </p>
          </div>
        </div>

        <span className="px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-full text-sm font-medium">
          {CITY_NAMES[post.city]}
        </span>
      </div>

      {/* Meeting Info */}
      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
          <span className="text-sm capitalize">{formattedDate}</span>
          {post.meeting_time && <span className="text-sm">ob {post.meeting_time}</span>}
        </div>

        {post.restaurant && (
          <div className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
            <span className="text-sm">{post.restaurant.name}</span>
          </div>
        )}

        {post.description && (
          <p className="text-gray-700 dark:text-gray-300 text-sm mt-3">
            {post.description}
          </p>
        )}
      </div>

      {/* Participants */}
      <div className="flex items-center gap-4 mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
          <span className="text-sm text-gray-700 dark:text-gray-300">
            {participantCount + 1} / {post.max_participants} udeležencev
          </span>
        </div>

        {participantCount > 0 && (
          <div className="flex -space-x-2">
            {post.participants
              ?.filter((p) => p.status === 'confirmed')
              .slice(0, 3)
              .map((participant) => (
                <div
                  key={participant.id}
                  className="w-8 h-8 bg-gradient-to-br from-green-500 to-teal-600 rounded-full flex items-center justify-center text-white text-xs font-bold border-2 border-white dark:border-gray-800"
                  title={participant.user?.full_name}
                >
                  {participant.user?.full_name.charAt(0)}
                </div>
              ))}
            {participantCount > 3 && (
              <div className="w-8 h-8 bg-gray-300 dark:bg-gray-600 rounded-full flex items-center justify-center text-gray-700 dark:text-gray-300 text-xs font-bold border-2 border-white dark:border-gray-800">
                +{participantCount - 3}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-3">
        {!isAuthor && !isParticipant && (
          <button
            onClick={() => onJoin(post.id)}
            className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
          >
            Pridruži se
          </button>
        )}

        {!isAuthor && isParticipant && (
          <button
            onClick={() => onLeave(post.id)}
            className="flex-1 bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors"
          >
            Odjavi se
          </button>
        )}

        {isAuthor && (
          <div className="flex-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 font-medium py-2 px-4 rounded-lg text-center">
            Tvoja objava
          </div>
        )}

        <button className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
        </button>
      </div>
    </div>
  )
}
