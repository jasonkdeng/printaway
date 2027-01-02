-- Dedicated Gmail notifications. Apply to an isolated test database first.
-- No customer names, contact details, product files, or message contents are stored.
begin;
create table public.printaway_alert_outbox (
  kind text not null check (kind in ('quote_submitted','order_paid','shipping_review')),
  reference text not null check (reference ~ '^[A-Za-z0-9_-]{1,100}$'),
  status text not null default 'pending' check (status in ('pending','sending','sent','needs_review')),
  created_at timestamptz not null default now(),
  claimed_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (kind, reference)
);
alter table public.printaway_alert_outbox enable row level security;
revoke all on table public.printaway_alert_outbox from public, anon, authenticated;
grant select, insert, update, delete on table public.printaway_alert_outbox to service_role;
create index printaway_alert_outbox_pending_idx on public.printaway_alert_outbox (created_at) where status = 'pending';
-- Delete notification references once the associated checkout/quote has
-- been removed by the existing retention job.
create function public.remove_orphaned_printaway_alerts()
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare v_removed integer;
begin
  delete from public.printaway_alert_outbox a
  where (a.kind = 'quote_submitted' and not exists (
    select 1 from public.quote_requests q where q.public_reference = a.reference
  ))
  or (a.kind in ('order_paid', 'shipping_review') and not exists (
    select 1 from public.shop_checkout_orders o where o.id::text = a.reference
  ));
  get diagnostics v_removed = row_count;
  return v_removed;
end;
$$;
revoke all on function public.remove_orphaned_printaway_alerts() from public, anon, authenticated;
grant execute on function public.remove_orphaned_printaway_alerts() to service_role;
commit;
