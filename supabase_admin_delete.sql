-- SQL rápido para permitir que Administradores excluam definitivamente utilizadores e dados associados
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.profiles
    where (id = auth.uid() or lower(email) = public.current_user_email())
      and lower(trim(coalesce(role, ''))) in ('administrador', 'admin')
      and coalesce(banned, false) = false
  );
$$;

drop policy if exists "Apagar perfil admin" on public.profiles;
create policy "Apagar perfil admin" on public.profiles
  for delete to authenticated using (
    public.is_admin()
  );
grant delete on table public.profiles to authenticated;


-- Função segura para transferir StubCoins entre utilizadores sem bloqueio RLS no perfil do destinatário
create or replace function public.transfer_stub_coins(
  p_recipient_email text,
  p_amount bigint,
  p_note text default ''
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sender_id uuid := auth.uid();
  v_sender_email text;
  v_sender_coins int;
  v_recipient_id uuid;
  v_recipient_email text;
  v_recipient_coins int;
  v_recipient_name text;
  v_clean_recipient text := lower(trim(coalesce(p_recipient_email, '')));
begin
  if v_sender_id is null then
    return jsonb_build_object('ok', false, 'error', 'Sessão inválida.');
  end if;

  if p_amount is null or p_amount <= 0 then
    return jsonb_build_object('ok', false, 'error', 'Quantidade inválida.');
  end if;

  select lower(trim(coalesce(email, ''))), coalesce(coins, 50)
    into v_sender_email, v_sender_coins
  from public.profiles
  where id = v_sender_id
    and coalesce(banned, false) = false;

  if v_sender_email is null then
    return jsonb_build_object('ok', false, 'error', 'Perfil do remetente não encontrado ou suspenso.');
  end if;

  if v_clean_recipient = '' or v_clean_recipient = v_sender_email then
    return jsonb_build_object('ok', false, 'error', 'Destinatário inválido.');
  end if;

  if v_sender_coins < p_amount then
    return jsonb_build_object('ok', false, 'error', 'Saldo insuficiente.');
  end if;

  select id, lower(trim(coalesce(email, ''))), coalesce(coins, 50), coalesce(name, email)
    into v_recipient_id, v_recipient_email, v_recipient_coins, v_recipient_name
  from public.profiles
  where lower(trim(coalesce(email, ''))) = v_clean_recipient
    and coalesce(banned, false) = false
  limit 1;

  if v_recipient_id is null then
    return jsonb_build_object('ok', false, 'error', 'Destinatário não encontrado.');
  end if;

  update public.profiles
     set coins = v_sender_coins - p_amount
   where id = v_sender_id;

  update public.profiles
     set coins = v_recipient_coins + p_amount
   where id = v_recipient_id;

  insert into public.coin_transactions (sender_email, recipient_email, amount, tx_type, description)
  values (
    v_sender_email,
    v_recipient_email,
    p_amount,
    'transfer',
    coalesce(nullif(trim(p_note), ''), 'Transferência para ' || v_recipient_name)
  );

  return jsonb_build_object(
    'ok', true,
    'sender_coins', v_sender_coins - p_amount,
    'recipient_coins', v_recipient_coins + p_amount,
    'recipient_name', v_recipient_name
  );
end;
$$;

grant execute on function public.transfer_stub_coins(text, bigint, text) to authenticated;

-- v40: Títulos exclusivos desbloqueáveis (THE KING, THE QUEEN, The Creator) e preferência de tag
alter table public.profiles add column if not exists active_title text default 'auto';
alter table public.profiles add column if not exists creator_tag_variant text default 'auto';
