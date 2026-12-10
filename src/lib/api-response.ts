import { NextResponse } from 'next/server';
import { randomUUID } from 'crypto';

export function apiError(
  status: number,
  code: string,
  message: string,
  details?: unknown
) {
  return NextResponse.json(
    {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
      trace_id: randomUUID(),
    },
    { status }
  );
}

export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}
