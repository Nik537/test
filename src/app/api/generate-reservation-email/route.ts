import Anthropic from '@anthropic-ai/sdk'
import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import type { PostWithDetails } from '@/types/database'
import { CITY_NAMES, INDUSTRY_NAMES } from '@/types/database'

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
})

export async function POST(request: Request) {
  try {
    const { postId } = await request.json()

    if (!postId) {
      return NextResponse.json({ error: 'Post ID is required' }, { status: 400 })
    }

    const supabase = await createClient()

    // Get the post with all details
    const { data: post, error: postError } = await supabase
      .from('posts')
      .select(`
        *,
        author:profiles!posts_author_id_fkey(*),
        restaurant:restaurants(*),
        participants(*, user:profiles(*))
      `)
      .eq('id', postId)
      .single()

    if (postError || !post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 })
    }

    const postWithDetails = post as unknown as PostWithDetails

    if (!postWithDetails.restaurant) {
      return NextResponse.json({ error: 'No restaurant selected' }, { status: 400 })
    }

    // Count confirmed participants (including author)
    const participantCount =
      (postWithDetails.participants?.filter((p) => p.status === 'confirmed').length || 0) + 1

    // Prepare data for email generation
    const meetingDate = new Date(postWithDetails.meeting_date).toLocaleDateString('sl-SI', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

    const participants = [
      {
        name: postWithDetails.author.full_name,
        industry: INDUSTRY_NAMES[postWithDetails.author.industry],
      },
      ...(postWithDetails.participants
        ?.filter((p) => p.status === 'confirmed' && p.user)
        .map((p) => ({
          name: p.user!.full_name,
          industry: INDUSTRY_NAMES[p.user!.industry],
        })) || []),
    ]

    // Generate email using Claude
    const message = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: `Napišite profesionalen email v slovenščini za rezervacijo mize v gostilni.

Podatki za rezervacijo:
- Gostilna: ${postWithDetails.restaurant.name}
- Naslov: ${postWithDetails.restaurant.address}
- Datum: ${meetingDate}
- Čas: ${postWithDetails.meeting_time || 'med 12:00 in 14:00'}
- Število oseb: ${participantCount}
- Organizator: ${postWithDetails.author.full_name}
- Udeleženci iz panog: ${participants.map((p) => p.industry).join(', ')}

Email naj bo:
- Profesionalen in prijazen
- Kratek in jedrnat
- Vključuje vse potrebne informacije
- Prosi za potrditev rezervacije
- Vključuje kontaktne podatke organizatorja

Uporabi knjižno slovenščino in primeren ton za poslovno komunikacijo. Ne vključuj zadeve (subject) - samo besedilo emaila.`,
        },
      ],
    })

    const emailContent = message.content[0].type === 'text' ? message.content[0].text : ''

    // Generate subject line
    const subjectMessage = await anthropic.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 100,
      messages: [
        {
          role: 'user',
          content: `Napišite kratko in profesionalno zadevo (subject) emaila v slovenščini za rezervacijo mize:
- Gostilna: ${postWithDetails.restaurant.name}
- Datum: ${meetingDate}
- Število oseb: ${participantCount}

Zadeva naj bo kratka (max 10 besed) in jedrnata. Vrni samo besedilo zadeve brez dodatnih pojasnil.`,
        },
      ],
    })

    const emailSubject =
      subjectMessage.content[0].type === 'text' ? subjectMessage.content[0].text : 'Rezervacija'

    return NextResponse.json({
      success: true,
      email: {
        to: postWithDetails.restaurant.email || '',
        subject: emailSubject.trim(),
        body: emailContent,
        metadata: {
          restaurantName: postWithDetails.restaurant.name,
          participantCount,
          meetingDate: postWithDetails.meeting_date,
          meetingTime: postWithDetails.meeting_time,
          city: CITY_NAMES[postWithDetails.city],
        },
      },
    })
  } catch (error) {
    console.error('Error generating email:', error)
    return NextResponse.json(
      { error: 'Failed to generate email', details: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 }
    )
  }
}
