import { requireUser } from '@/lib/require-user'
import { searchEmployees } from '@/lib/employees'

export async function GET(request: Request) {
  if (!(await requireUser())) {
    return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  const q = (new URL(request.url).searchParams.get('q') || '').trim().slice(0, 100)

  try {
    const employees = await searchEmployees(q)
    return Response.json({ success: true, employees })
  } catch (err) {
    console.error('Employee search failed:', err)
    return Response.json({ success: false, error: 'Could not load employees' }, { status: 500 })
  }
}