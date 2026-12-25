import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { jsonError } from '@/lib/utils';
import { getRazorpay } from '@/lib/payments/razorpay';
import crypto from 'crypto';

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

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = body ?? {};

    if (
      typeof razorpay_order_id !== 'string' ||
      typeof razorpay_payment_id !== 'string' ||
      typeof razorpay_signature !== 'string'
    ) {
      return jsonError('Invalid payment details.');
    }

    const admin = createAdminClient();

    const { data: payment, error } = await admin
      .from('payments')
      .select('*')
      .eq('razorpay_order_id', razorpay_order_id)
      .eq('business_id', profile.business_id)
      .single();

    if (error || !payment) {
      return jsonError('Payment record not found.', 404);
    }

    if (payment.status === 'paid') {
      if (payment.razorpay_payment_id === razorpay_payment_id) {
        return Response.json({
          success: true,
          message: 'Payment already verified.',
        });
      }

      return jsonError('Payment already processed.', 409);
    }

    if (payment.status !== 'created') {
      return jsonError('Payment is not eligible for verification.', 400);
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;

    if (!secret) {
      return jsonError('Payment configuration missing.', 503);
    }

    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest();

    if (!/^[a-f0-9]{64}$/i.test(razorpay_signature)) {
      return jsonError('Invalid payment signature.', 400);
    }

    const receivedSignature = Buffer.from(razorpay_signature, 'hex');

    if (
      receivedSignature.length !== expectedSignature.length ||
      !crypto.timingSafeEqual(receivedSignature, expectedSignature)
    ) {
      return jsonError('Payment signature verification failed.', 400);
    }

    const capturedPayment = await getRazorpay().payments.fetch(
      razorpay_payment_id
    );

    if (
      capturedPayment.order_id !== razorpay_order_id ||
      capturedPayment.amount !== Number(payment.amount_paise) ||
      capturedPayment.currency !== 'INR' ||
      capturedPayment.status !== 'captured'
    ) {
      return jsonError('Payment is not captured or amount does not match.', 400);
    }

    const { data: confirmation, error: confirmationError } =
      await admin.rpc('confirm_paid_order', {
        p_payment_id: payment.id,
        p_razorpay_payment_id: razorpay_payment_id,
      });

    if (confirmationError || !confirmation?.success) {
      console.error('Paid order confirmation failed:', confirmationError);

      return jsonError(
        'Payment was captured but order confirmation failed. Please contact support.',
        409
      );
    }

    return Response.json({
      success: true,
      message: 'Payment verified and order confirmed.',
    });

  } catch (error) {
    console.error('Payment verification failed:', error);
    return jsonError('Payment verification failed.', 500);
  }
}
