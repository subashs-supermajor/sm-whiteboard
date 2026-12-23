import { Suspense } from 'react'
import { WorkspaceInviteForm } from '@/components/workspace/WorkspaceInviteForm'

export default function WorkspaceInvitePage() {
  return (
    <Suspense>
      <WorkspaceInviteForm />
    </Suspense>
  )
}
