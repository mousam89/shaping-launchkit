import { createClient } from '@/lib/supabase/server';
import { jsonError } from '@/lib/utils';

export async function POST(request: Request) {
  const db = await createClient();
  if (!db) return jsonError('Supabase is not configured.', 503);

  const { data: { user } } = await db.auth.getUser();
  if (!user) return jsonError('Unauthorized', 401);

  const { data: profile } = await db
    .from('profiles')
    .select('business_id')
    .eq('id', user.id)
    .single();

  if (!profile?.business_id) {
    return jsonError('Workspace not found', 403);
  }

  const body = await request.json().catch(() => null);

  if (
    !body ||
    typeof body.order_id !== 'string' ||
    !['confirm', 'fulfil', 'cancel'].includes(body.action)
  ) {
    return jsonError('Invalid order action.');
  }

  if (body.action === 'fulfil') {
    const { data, error } = await db.rpc('fulfil_order', {
      p_order_id: body.order_id
    });

    if (error) return jsonError(error.message, 400);
    return Response.json({ data });
  }

  const status = body.action === 'confirm'
    ? 'confirmed'
    : 'cancelled';

  const allowedStatuses = body.action === 'confirm'
    ? ['pending']
    : ['pending', 'confirmed'];

  const { data, error } = await db
    .from('orders')
    .update({ status })
    .eq('id', body.order_id)
    .eq('business_id', profile.business_id)
    .in('status', allowedStatuses)
    .is('stock_deducted_at', null)
    .select('id, status')
    .maybeSingle();

  if (error) return jsonError(error.message, 400);
  if (!data) return jsonError('Order not found or action not allowed.', 400);

  return Response.json({ data });
}
