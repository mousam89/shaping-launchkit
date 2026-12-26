
import { createClient } from '@/lib/supabase/server';
import { jsonError } from '@/lib/utils';

async function getWorkspace() {
  const db = await createClient();
  if (!db) return { error: jsonError('Supabase is not configured.', 503) };

  const { data: { user } } = await db.auth.getUser();
  if (!user) return { error: jsonError('Unauthorized', 401) };

  const { data: profile } = await db
    .from('profiles')
    .select('business_id')
    .eq('id', user.id)
    .single();

  if (!profile?.business_id) {
    return { error: jsonError('Workspace not found', 403) };
  }

  return { db, businessId: profile.business_id };
}

function validStock(value: unknown) {
  return Number.isSafeInteger(value) && Number(value) >= 0;
}

function validImagePath(value: unknown, businessId: string) {
  return typeof value === 'string' &&
    value.startsWith(`${businessId}/`) &&
    value.split('/').length === 2 &&
    !value.includes('..');
}

export async function GET() {
  const workspace = await getWorkspace();
  if ('error' in workspace) return workspace.error;

  const { data, error } = await workspace.db
    .from('products')
    .select('*')
    .eq('business_id', workspace.businessId)
    .order('created_at', { ascending: false });

  if (error) return jsonError(error.message, 500);
  return Response.json({ data });
}

export async function POST(request: Request) {
  const workspace = await getWorkspace();
  if ('error' in workspace) return workspace.error;

  const body = await request.json().catch(() => null);
  if (!body || typeof body.name !== 'string' || !body.name.trim()) {
    return jsonError('Product name is required.');
  }

  const price = Number(body.price_paise ?? 0);
  const stock = body.stock_quantity ?? 0;

  if (!Number.isSafeInteger(price) || price < 0) {
    return jsonError('Invalid product price.');
  }

  if (!validStock(stock)) {
    return jsonError('Stock must be a non-negative whole number.');
  }

  if (body.image_path != null &&
      !validImagePath(body.image_path, workspace.businessId)) {
    return jsonError('Invalid product image path.');
  }

  const { data, error } = await workspace.db
    .from('products')
    .insert({
      business_id: workspace.businessId,
      name: body.name.trim(),
      description: typeof body.description === 'string' ? body.description : null,
      price_paise: price,
      sku: typeof body.sku === 'string' ? body.sku : null,
      category: typeof body.category === 'string' ? body.category : null,
      stock_quantity: stock,
      image_path: body.image_path ?? null
    })
    .select()
    .single();

  if (error) return jsonError(error.message, 400);
  return Response.json({ data }, { status: 201 });
}

export async function PUT(request: Request) {
  const workspace = await getWorkspace();
  if ('error' in workspace) return workspace.error;

  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== 'string' ||
      typeof body.name !== 'string' || !body.name.trim()) {
    return jsonError('Product ID and name are required.');
  }

  const price = Number(body.price_paise);
  if (!Number.isSafeInteger(price) || price < 0) {
    return jsonError('A valid non-negative price is required.');
  }

  const updates: Record<string, unknown> = {
    name: body.name.trim(),
    price_paise: price,
    description: typeof body.description === 'string' ? body.description : null,
    sku: typeof body.sku === 'string' ? body.sku : null,
    category: typeof body.category === 'string' ? body.category : null
  };

  if (body.stock_quantity !== undefined) {
    if (!validStock(body.stock_quantity)) {
      return jsonError('Stock must be a non-negative whole number.');
    }
    updates.stock_quantity = body.stock_quantity;
  }

  if (body.image_path !== undefined) {
    if (body.image_path !== null &&
        !validImagePath(body.image_path, workspace.businessId)) {
      return jsonError('Invalid product image path.');
    }
    updates.image_path = body.image_path;
  }

  const { data, error } = await workspace.db
    .from('products')
    .update(updates)
    .eq('id', body.id)
    .eq('business_id', workspace.businessId)
    .select()
    .maybeSingle();

  if (error) return jsonError(error.message, 400);
  if (!data) return jsonError('Product not found.', 404);

  return Response.json({ data });
}

export async function DELETE(request: Request) {
  const workspace = await getWorkspace();
  if ('error' in workspace) return workspace.error;

  const body = await request.json().catch(() => null);
  if (!body || typeof body.id !== 'string') {
    return jsonError('Product ID is required.');
  }

  const { data, error } = await workspace.db
    .from('products')
    .delete()
    .eq('id', body.id)
    .eq('business_id', workspace.businessId)
    .select('id')
    .maybeSingle();

  if (error) return jsonError(error.message, 400);
  if (!data) return jsonError('Product not found.', 404);

  return Response.json({ success: true });
}

