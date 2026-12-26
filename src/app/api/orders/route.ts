import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { jsonError } from '@/lib/utils';
export async function GET() {
  const db = await createClient();
  if (!db) return jsonError('Supabase is not configured.', 503);

  const { data: { user } } = await db.auth.getUser();
  if (!user) return jsonError('Unauthorized', 401);

  const { data: profile } = await db
    .from('profiles')
    .select('business_id')
    .eq('id', user.id)
    .single();

  if (!profile?.business_id) return jsonError('Workspace not found', 403);

  const { data: orders, error } = await db
    .from('orders')
    .select('*,order_items(*)')
    .eq('business_id', profile.business_id)
    .order('created_at', { ascending: false });

  if (error) return jsonError(error.message, 500);

  const paymentStatuses: Record<string, string> = {};
  const orderIds = (orders ?? []).map(order => order.id);

  if (orderIds.length > 0) {
    const admin = createAdminClient();

    const { data: payments, error: paymentError } = await admin
      .from('payments')
      .select('order_id,status')
      .eq('business_id', profile.business_id)
      .in('order_id', orderIds);

    if (paymentError) {
      console.error('Order payment status lookup failed:', paymentError);
      return jsonError('Could not load payment statuses.', 500);
    }

    for (const payment of payments ?? []) {
      if (
        payment.status === 'paid' ||
        !paymentStatuses[payment.order_id]
      ) {
        paymentStatuses[payment.order_id] = payment.status;
      }
    }
  }

  const result = (orders ?? []).map(order => ({
    ...order,
    payment_status: paymentStatuses[order.id] ?? 'not_started',
  }));

  return Response.json({ data: result });
}

export async function POST(request:Request){const db=await createClient();if(!db)return jsonError('Supabase is not configured.',503);const {data:{user}}=await db.auth.getUser();if(!user)return jsonError('Unauthorized',401);const {data:p}=await db.from('profiles').select('business_id').eq('id',user.id).single();if(!p?.business_id)return jsonError('Workspace not found',403);const b=await request.json().catch(()=>null);if(!b||!Array.isArray(b.items)||b.items.length<1||b.items.length>50)return jsonError('Provide between 1 and 50 order items.');if(b.customer_id){const {data:c}=await db.from('customers').select('id').eq('id',b.customer_id).eq('business_id',p.business_id).maybeSingle();if(!c)return jsonError('Customer does not belong to this workspace.');}const ids=b.items.map((x:{product_id:string})=>x.product_id);if(ids.some((x:unknown)=>typeof x!=='string'))return jsonError('Invalid product id.');const {data:products,error:pe}=await db.from('products').select('id,price_paise,name').eq('business_id',p.business_id).in('id',ids);if(pe||!products||products.length!==new Set(ids).size)return jsonError('One or more products are invalid for this workspace.');const lines=b.items.map((x:{product_id:string;quantity:number})=>{const product=products.find((y:{id:string;price_paise:number;name:string})=>y.id===x.product_id)!;return {product_id:product.id,product_name:product.name,quantity:x.quantity,unit_price_paise:product.price_paise,line_total_paise:product.price_paise*x.quantity};});if(lines.some((x: { quantity: number; line_total_paise: number }) =>!Number.isSafeInteger(x.quantity)||x.quantity<1||x.quantity>100000||!Number.isSafeInteger(x.line_total_paise)))return jsonError('Invalid quantity or order total.');const total=lines.reduce((s: number,x: { line_total_paise: number })=>s+x.line_total_paise,0);if(!Number.isSafeInteger(total))return jsonError('Order total is too large.');const {data:order,error}=await db.from('orders').insert({business_id:p.business_id,customer_id:b.customer_id??null,status:'pending',total_paise:total}).select().single();if(error)return jsonError(error.message,400);const {error:ie}=await db.from('order_items').insert(lines.map((x: { product_id: string; product_name: string; quantity: number; unit_price_paise: number; line_total_paise: number })=>({...x,order_id:order.id,business_id:p.business_id})));if(ie){await db.from('orders').delete().eq('id',order.id);return jsonError('Could not save order items.',500);}return Response.json({data:order},{status:201});}
