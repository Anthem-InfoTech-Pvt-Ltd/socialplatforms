import sql from 'mssql'
import { requireUser } from '@/lib/require-user'

interface Employee {
  id: string
  name: string
  designation: string | null
  joiningDate: string | null // ISO date
  birthday: string | null // ISO date
  photoUrl: string | null
}

let poolPromise: Promise<sql.ConnectionPool> | null = null

function getPool() {
  if (!poolPromise) {
    poolPromise = new sql.ConnectionPool({
      server: process.env.DB_SERVER!,
      database: process.env.DB_DATABASE!,
      user: process.env.DB_USER!,
      password: process.env.DB_PASSWORD!,
      port: Number(process.env.DB_PORT || 1433),
      options: {
        encrypt: process.env.DB_ENCRYPT === 'true',
        trustServerCertificate: process.env.DB_TRUST_CERT === 'true',
      },
      pool: { max: 5, idleTimeoutMillis: 30_000 },
      connectionTimeout: 10_000,
      requestTimeout: 15_000,
    })
      .connect()
      .catch((err) => {
        poolPromise = null
        throw err
      })
  }
  return poolPromise
}

const ACTIVE_ID = Number(process.env.EMPLOYEE_ACTIVE_ID || 1)

const titleCase = (s: string) => s.trim().toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())

function resolvePhoto(employeeId: number | string, pictureUrl: string | null): string | null {
  if (pictureUrl && /^https?:\/\//i.test(pictureUrl.trim())) return pictureUrl.trim()
  const base = process.env.EMPLOYEE_API_BASE_URL
  return base ? `${base.replace(/\/+$/, '')}/employee/image/${employeeId}` : null
}

const toIso = (v: unknown) => (v ? new Date(v as any).toISOString() : null)

function map(row: any): Employee {
  return {
    id: String(row.EmployeeId),
    name: titleCase(String(row.Name || '')),
    designation: row.Designation ? String(row.Designation).trim() : null,
    joiningDate: toIso(row.JoiningDate),
    birthday: toIso(row.Birthday),
    photoUrl: resolvePhoto(row.EmployeeId, row.EmployeePictureUrl),
  }
}

// Date columns may be stored as text in different formats (dd/mm/yyyy, dd-mm-yyyy, yyyy-mm-dd...).
// Try several styles so valid dates are not lost; invalid ones still become NULL (no error 242).
// Only safe columns are selected: no salary, bank, PAN, contact, address or password.
const QUERY = `
  SELECT TOP (50)
    e.EmployeeId,
    e.Name,
    e.Designation,
    jd.JoiningDate,
    bd.Birthday,
    e.EmployeePictureUrl
  FROM tbl_Employees e
  CROSS APPLY (SELECT CAST(e.JoiningDate AS VARCHAR(50)) AS v) j
  CROSS APPLY (SELECT CAST(e.Birthday AS VARCHAR(50)) AS v) b
  CROSS APPLY (SELECT COALESCE(
    TRY_CONVERT(datetime, j.v, 103),
    TRY_CONVERT(datetime, j.v, 105),
    TRY_CONVERT(datetime, j.v)
  ) AS JoiningDate) jd
  CROSS APPLY (SELECT COALESCE(
    TRY_CONVERT(datetime, b.v, 103),
    TRY_CONVERT(datetime, b.v, 105),
    TRY_CONVERT(datetime, b.v)
  ) AS Birthday) bd
  WHERE e.ActiveId = @activeId
    AND ISNULL(e.IsDeleted, 0) = 0
    AND (@id IS NULL OR CAST(e.EmployeeId AS VARCHAR(50)) = @id)
    AND (@q IS NULL OR e.Name LIKE @q)
  ORDER BY
    CASE WHEN jd.JoiningDate IS NULL THEN 1 ELSE 0 END,
    jd.JoiningDate DESC,
    e.Name
`

export async function GET(request: Request) {
  if (!(await requireUser())) {
    return Response.json({ success: false, error: 'Unauthorized' }, { status: 401 })
  }

  const params = new URL(request.url).searchParams
  const q = (params.get('q') || '').trim().slice(0, 100)
  const id = (params.get('id') || '').trim().slice(0, 50)

  try {
    const pool = await getPool()
    const result = await pool
      .request()
      .input('activeId', sql.Int, ACTIVE_ID)
      .input('q', sql.NVarChar(102), q ? `%${q}%` : null)
      .input('id', sql.VarChar(50), id || null)
      .query(QUERY)

    const employees = result.recordset.map(map).filter((e) => e.name)
    return Response.json({ success: true, employees })
  } catch (err) {
    console.error('Employee search failed:', err)
    return Response.json({ success: false, error: 'Could not load employees' }, { status: 500 })
  }
}