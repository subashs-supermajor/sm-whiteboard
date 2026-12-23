import { ResetPasswordForm } from '@/components/auth/ResetPasswordForm'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Choose a New Password — SM Whiteboard',
  description: 'Set a new password for your account',
}

export default function ResetPasswordPage() {
  return <ResetPasswordForm />
}
