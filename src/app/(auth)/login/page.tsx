import { LoginForm } from '@/components/auth/LoginForm'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Log In — SM Whiteboard',
  description: 'Log in to access your cloud visual workspace',
}

export default function LoginPage() {
  return <LoginForm />
}
