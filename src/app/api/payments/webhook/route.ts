import { createHmac, timingSafeEqual } from 'crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { jsonError } from '@/lib/utils';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;

    if (!secret) {
      return jsonError('Webhook configuration missing.', 503);
    }

    const signature = request.headers.get('x-razorpay-signature');
    const rawBody = await request.text();

    if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) {
      return jsonError('Invalid webhook signature.', 400);
    }

    const expected = createHmac('sha256', secret)
      .update(rawBody)
      .digest();

    const received = Buffer.from(signature, 'hex');

    if (
      received.length !== expected.length ||
      !timingSafeEqual(received, expected)
    ) {
      return jsonError('Webhook signature verification failed.', 400);
    }

    const event = JSON.parse(rawBody);

    if (event.event !== 'payment.captured') {
      return Response.json({ received: true, ignored: true });
    }

    const paymentEntity = event.payload?.payment?.entity;

    if (
      !paymentEntity ||
      paymentEntity.status !== 'captured' ||
      typeof paymentEntity.order_id !== 'string' ||
      typeof paymentEntity.id !== 'string'
    ) {
      return jsonError('Invalid captured payment event.', 400);
    }

    const admin = createAdminClient();

    const { data: payment, error } = await admin
      .from('payments')
      .select('id, amount_paise, status, razorpay_payment_id')
      .eq('razorpay_order_id', paymentEntity.order_id)
      .maybeSingle();

    if (error) {
      console.error('Webhook payment lookup failed:', error);
      return jsonError('Payment lookup failed.', 500);
    }

    if (!payment) {
      return jsonError('Payment record not found.', 404);
    }

    if (
      Number(payment.amount_paise) !== paymentEntity.amount ||
      paymentEntity.currency !== 'INR'
    ) {
      return jsonError('Payment amount mismatch.', 400);
    }

    if (payment.status === 'paid') {
      if (payment.razorpay_payment_id === paymentEntity.id) {
        const { error: logError } = await admin
          .from('payments')
          .update({ webhook_received_at: new Date().toISOString() })
          .eq('id', payment.id);

        if (logError) {
          console.error('Webhook delivery recording failed:', logError);
          return jsonError('Webhook recording failed.', 500);
        }

        return Response.json({ received: true, already_processed: true });
      }

      return jsonError('Payment already processed.', 409);
    }

    if (payment.status !== 'created') {
      return jsonError('Payment is not eligible for confirmation.', 400);
    }

    const { data: confirmation, error: confirmationError } =
      await admin.rpc('confirm_paid_order', {
        p_payment_id: payment.id,
        p_razorpay_payment_id: paymentEntity.id,
      });

    if (confirmationError || !confirmation?.success) {
      console.error('Webhook order confirmation failed:', confirmationError);
      return jsonError('Order confirmation failed.', 500);
    }

    const { error: logError } = await admin
      .from('payments')
      .update({ webhook_received_at: new Date().toISOString() })
      .eq('id', payment.id);

    if (logError) {
      console.error('Webhook delivery recording failed:', logError);
      return jsonError('Webhook recording failed.', 500);
    }

    return Response.json({ received: true, success: true });

  } catch (error) {
    console.error('Razorpay webhook failed:', error);
    return jsonError('Webhook processing failed.', 500);
  }
}
