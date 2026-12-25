import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import WorkspaceManager from '@/components/WorkspaceManager';

export const dynamic = 'force-dynamic';

export default async function CustomersPage() {
  const supabase = await createClient();

  if (!supabase) {
    return <div className="notice">Supabase is not configured.</div>;
  }

  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  return <WorkspaceManager initialTab="customers" />;
}
