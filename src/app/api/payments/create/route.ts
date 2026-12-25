import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { jsonError } from '@/lib/utils';
import { getRazorpay } from '@/lib/payments/razorpay';

export async function POST(request: Request) {
  try {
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
    const orderId = body?.order_id;

    if (typeof orderId !== 'string') {
      return jsonError('Invalid order ID.');
    }

    const { data: order, error } = await db
      .from('orders')
      .select('id, business_id, total_paise, status')
      .eq('id', orderId)
      .eq('business_id', profile.business_id)
      .single();

    if (error || !order) return jsonError('Order not found.', 404);

    if (order.status !== 'pending') {
      return jsonError('Order is not eligible for payment.', 400);
    }

    const amount = Number(order.total_paise);

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      return jsonError('Invalid order amount.', 400);
    }

    const admin = createAdminClient();

    const { data: existing } = await admin
      .from('payments')
      .select('id, razorpay_order_id, amount_paise, status')
      .eq('order_id', order.id)
      .eq('status', 'created')
      .maybeSingle();

    if (existing) {
      return Response.json({
        key_id: process.env.RAZORPAY_KEY_ID,
        razorpay_order_id: existing.razorpay_order_id,
        amount: Number(existing.amount_paise),
        currency: 'INR',
      });
    }

    const paymentOrder = await getRazorpay().orders.create({
      amount,
      currency: 'INR',
      receipt: order.id,
    });

    const { error: paymentError } = await admin
      .from('payments')
      .insert({
        order_id: order.id,
        business_id: profile.business_id,
        razorpay_order_id: paymentOrder.id,
        amount_paise: amount,
        status: 'created',
      });

    if (paymentError) {
      console.error('Payment record creation failed:', paymentError);
      return jsonError('Could not save payment record.', 500);
    }

    return Response.json({
      key_id: process.env.RAZORPAY_KEY_ID,
      razorpay_order_id: paymentOrder.id,
      amount,
      currency: 'INR',
    });

  } catch (error) {
    console.error('Razorpay order creation failed:', error);
    return jsonError('Could not create payment order.', 500);
  }
}
