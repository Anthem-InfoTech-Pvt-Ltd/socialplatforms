// lib/employees.ts
import sql from 'mssql'

export interface Employee {
  id: string
  name: string
  designation: string | null
  joiningDate: string | null // ISO date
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

const titleCase = (s: string) =>
  s.trim().toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())

function resolvePhoto(employeeId: number | string, pictureUrl: string | null): string | null {
  if (pictureUrl && /^https?:\/\//i.test(pictureUrl.trim())) return pictureUrl.trim()
  const base = process.env.EMPLOYEE_API_BASE_URL
  return base ? `${base.replace(/\/+$/, '')}/employee/image/${employeeId}` : null
}

function map(row: any): Employee {
  return {
    id: String(row.EmployeeId),
    name: titleCase(String(row.Name || '')),
    designation: row.Designation ? String(row.Designation).trim() : null,
    joiningDate: row.JoiningDate ? new Date(row.JoiningDate).toISOString() : null,
    photoUrl: resolvePhoto(row.EmployeeId, row.EmployeePictureUrl),
  }
}

// Only safe columns: no salary, bank, PAN, contact, address or password is selected.
// TRY_CONVERT returns NULL for invalid date strings instead of throwing error 242.
const BASE = `
  SELECT TOP (50)
    e.EmployeeId,
    e.Name,
    e.Designation,
    TRY_CONVERT(datetime, CAST(e.JoiningDate AS VARCHAR(50))) AS JoiningDate,
    e.EmployeePictureUrl
  FROM tbl_Employees e
  WHERE e.ActiveId = @activeId
    AND ISNULL(e.IsDeleted, 0) = 0
`

// Recent joiners first; NULL/invalid dates last.
const ORDER_BY = `
  ORDER BY
    CASE WHEN TRY_CONVERT(datetime, CAST(e.JoiningDate AS VARCHAR(50))) IS NULL THEN 1 ELSE 0 END,
    TRY_CONVERT(datetime, CAST(e.JoiningDate AS VARCHAR(50))) DESC,
    e.Name
`

export async function searchEmployees(q: string): Promise<Employee[]> {
  const pool = await getPool()
  const result = await pool
    .request()
    .input('activeId', sql.Int, ACTIVE_ID)
    .input('q', sql.NVarChar(100), `%${q}%`)
    .query(`${BASE} AND e.Name LIKE @q ${ORDER_BY}`)
  return result.recordset.map(map).filter((e) => e.name)
}

export async function getEmployeeById(id: string): Promise<Employee | null> {
  const pool = await getPool()
  const result = await pool
    .request()
    .input('activeId', sql.Int, ACTIVE_ID)
    .input('id', sql.VarChar(50), id)
    .query(`${BASE} AND CAST(e.EmployeeId AS VARCHAR(50)) = @id`)
  return result.recordset[0] ? map(result.recordset[0]) : null
}