import { ForgotPasswordForm } from '@/components/auth/ForgotPasswordForm'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Forgot Password — SM Whiteboard',
  description: 'Recover access to your visual workspace',
}

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />
}
