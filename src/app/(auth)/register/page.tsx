import { RegisterForm } from '@/components/auth/RegisterForm'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Sign Up — SM Whiteboard',
  description: 'Create an account for your cloud visual workspace',
}

export default function RegisterPage() {
  return <RegisterForm />
}
