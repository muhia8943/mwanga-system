/** Turns a Supabase/Postgres error into a message that is safe and useful to show a member. */
export function friendlyError(e: any): string {
  const msg: string = e?.message ?? 'Something went wrong. Please try again.';
  if (e?.code === '23505' && /mpesa/i.test(msg)) return 'That M-Pesa code has already been used.';
  if (e?.code === '42501' || /row-level security/i.test(msg)) return 'You do not have permission to do that.';
  return msg;
}

/** Throws a friendly Error if the Supabase response has an error, otherwise returns its data. */
export function unwrap<T>(res: { data: T | null; error: any }): T {
  if (res.error) throw new Error(friendlyError(res.error));
  return res.data as T;
}
