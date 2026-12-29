// app/employee-post/page.tsx
import { Suspense } from 'react'
import { EmployeePostStudio } from '@/components/employee-post/EmployeePostStudio'
import { AppShell } from '@/components/layout/AppShell'

export const metadata = { title: 'Employee Post Studio' }

export default function EmployeePostPage() {
  return (
    <Suspense fallback={null}>
      <AppShell>
        <EmployeePostStudio />
      </AppShell>
    </Suspense>
  )
}