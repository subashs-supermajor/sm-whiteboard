import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const requested = searchParams.get('next') ?? '/workspaces'
  // Only pages of this app (no "//other-site" or "/\\other-site")
  const next = requested.startsWith('/') && !requested.startsWith('//') && !requested.startsWith('/\\') && requested !== '/' ? requested : '/workspaces'
  const errorDescription = searchParams.get('error_description') || searchParams.get('error')

  if (errorDescription) {
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(errorDescription)}`)
  }

  if (code) {
    const supabase = await createClient()
    if (supabase) {
      const { data, error } = await supabase.auth.exchangeCodeForSession(code)
      if (!error) {
        // A reset link signs the person in; they still have to choose a new password
        // (auth-js returns `redirectType` but does not declare it in its types)
        const redirectType = (data as { redirectType?: string | null } | null)?.redirectType
        const destination = redirectType === 'recovery' ? '/reset-password' : next
        return NextResponse.redirect(`${origin}${destination}`)
      }
      if (requested === '/reset-password') {
        return NextResponse.redirect(
          `${origin}/forgot-password?error=${encodeURIComponent('That reset link has expired or was already used. Send a new one.')}`
        )
      }
      // e.g. the link was used already, or opened in another browser than the one that asked for it
      const message = /code verifier|expired|invalid/i.test(error.message)
        ? 'That link has expired or was opened in a different browser. Please try again.'
        : error.message
      return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(message)}`)
    }
  }

  // Return the user to an error page or login with instructions
  return NextResponse.redirect(`${origin}/login?error=Could+not+authenticate+user`)
}
