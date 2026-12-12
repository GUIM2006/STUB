-- =========================================================
-- SCRIPT SQL PARA SUPABASE (TABELAS + GRUPOS PRIVADOS/ABERTOS + REPORTS + REALTIME)
-- =========================================================

create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text unique not null,
  name text not null,
  course text default 'Ensino Superior',
  bio text default '',
  role text default 'Caloiro',
  banned boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.materials (
  id bigint generated always as identity primary key,
  title text not null,
  subject text not null,
  link text not null,
  description text not null,
  author text not null,
  author_email text not null,
  created_at timestamptz default now()
);

create table if not exists public.forum_posts (
  id bigint generated always as identity primary key,
  title text not null,
  body text not null,
  author text not null,
  author_email text not null,
  votes int default 1,
  created_at timestamptz default now()
);

create table if not exists public.forum_replies (
  id bigint generated always as identity primary key,
  post_id bigint references public.forum_posts on delete cascade not null,
  text text not null,
  author text not null,
  author_email text not null,
  created_at timestamptz default now()
);

create table if not exists public.private_messages (
  id bigint generated always as identity primary key,
  sender_email text not null,
  recipient_email text not null,
  text text not null,
  created_at timestamptz default now()
);

create table if not exists public.chat_groups (
  id bigint generated always as identity primary key,
  name text not null,
  subject text default 'Geral',
  description text default '',
  is_private boolean default false,
  created_by text not null,
  created_at timestamptz default now()
);

-- Caso a tabela chat_groups já exista de antes, garantir a coluna is_private:
alter table public.chat_groups add column if not exists is_private boolean default false;

create table if not exists public.group_members (
  id bigint generated always as identity primary key,
  group_id bigint references public.chat_groups on delete cascade not null,
  member_email text not null,
  added_by text not null,
  created_at timestamptz default now(),
  unique(group_id, member_email)
);

create table if not exists public.group_messages (
  id bigint generated always as identity primary key,
  group_id bigint references public.chat_groups on delete cascade not null,
  sender_name text not null,
  sender_email text not null,
  text text not null,
  created_at timestamptz default now()
);

create table if not exists public.reports (
  id bigint generated always as identity primary key,
  reporter_email text not null,
  reporter_name text not null,
  target_type text not null, -- 'group_message' | 'private_message' | 'forum_post' | 'forum_reply'
  target_id text not null,
  group_id bigint,
  peer_email text,
  forum_post_id bigint,
  reported_author text not null,
  reported_email text,
  snippet text not null,
  reason text not null,
  status text default 'pendente', -- 'pendente' | 'resolvido'
  created_at timestamptz default now()
);

alter table public.reports add column if not exists reported_email text;

-- Campos extra de perfil académico e contactos
alter table public.profiles add column if not exists academic_year text default '';
alter table public.profiles add column if not exists university text default '';
alter table public.profiles add column if not exists skills text default '';
alter table public.profiles add column if not exists status_text text default 'Disponível para estudar';
alter table public.profiles add column if not exists discord_tag text default '';
alter table public.profiles add column if not exists github_url text default '';
alter table public.profiles add column if not exists linkedin_url text default '';

-- Avatar personalizado e tema cosmético individual por utilizador
alter table public.profiles add column if not exists avatar_url text default '';
alter table public.profiles add column if not exists cosmetic_theme text default 'default';

-- Moeda da aplicação (StubCoins) e Borda de Avatar por Cargo
alter table public.profiles add column if not exists coins int default 50;
alter table public.profiles add column if not exists avatar_frame text default 'auto';




alter table public.profiles enable row level security;
alter table public.materials enable row level security;
alter table public.forum_posts enable row level security;
alter table public.forum_replies enable row level security;
alter table public.private_messages enable row level security;
alter table public.chat_groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_messages enable row level security;
alter table public.reports enable row level security;

-- Funções auxiliares SECURITY DEFINER (com fallback de email e case-insensitive)
create or replace function public.current_user_email()
returns text
language sql
security definer
set search_path = public
stable
as $$
  select lower(coalesce(
    nullif(auth.jwt() ->> 'email', ''),
    (select email from public.profiles where id = auth.uid() limit 1),
    ''
  ));
$$;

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

create or replace function public.is_active_user()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select auth.uid() is not null
    and not exists (
      select 1
      from public.profiles
      where id = auth.uid()
        and coalesce(banned, false) = true
    );
$$;

create or replace function public.can_access_group(gid bigint)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from public.chat_groups g
    where g.id = gid
      and (
        coalesce(g.is_private, false) = false
        or lower(trim(g.created_by)) = public.current_user_email()
        or public.is_admin()
        or exists (
          select 1
          from public.group_members gm
          where gm.group_id = g.id
            and lower(trim(gm.member_email)) = public.current_user_email()
        )
      )
  );
$$;

grant execute on function public.current_user_email() to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_active_user() to authenticated;
grant execute on function public.can_access_group(bigint) to authenticated;

-- Limpar políticas anteriores
drop policy if exists "Perfis visíveis para autenticados" on public.profiles;
drop policy if exists "Inserir próprio perfil" on public.profiles;
drop policy if exists "Atualizar perfil" on public.profiles;

drop policy if exists "Ler materiais" on public.materials;
drop policy if exists "Inserir materiais" on public.materials;
drop policy if exists "Apagar materiais próprios ou admin" on public.materials;

drop policy if exists "Ler posts fórum" on public.forum_posts;
drop policy if exists "Criar post fórum" on public.forum_posts;
drop policy if exists "Votar post fórum" on public.forum_posts;
drop policy if exists "Apagar post fórum próprio ou admin" on public.forum_posts;

drop policy if exists "Ler respostas fórum" on public.forum_replies;
drop policy if exists "Criar resposta fórum" on public.forum_replies;
drop policy if exists "Apagar resposta própria ou admin" on public.forum_replies;

drop policy if exists "Ler apenas mensagens privadas próprias" on public.private_messages;
drop policy if exists "Enviar mensagem privada como próprio remetente" on public.private_messages;

drop policy if exists "Ler grupos" on public.chat_groups;
drop policy if exists "Criar grupos" on public.chat_groups;
drop policy if exists "Atualizar grupos admin ou criador" on public.chat_groups;
drop policy if exists "Apagar grupos admin ou criador" on public.chat_groups;

drop policy if exists "Ler membros de grupo" on public.group_members;
drop policy if exists "Adicionar membros de grupo" on public.group_members;
drop policy if exists "Remover membros de grupo" on public.group_members;

drop policy if exists "Ler mensagens de grupo" on public.group_messages;
drop policy if exists "Enviar mensagem de grupo" on public.group_messages;
drop policy if exists "Apagar mensagem de grupo própria ou admin" on public.group_messages;

drop policy if exists "Ler reports" on public.reports;
drop policy if exists "Criar report" on public.reports;
drop policy if exists "Atualizar report admin" on public.reports;
drop policy if exists "Apagar report admin" on public.reports;

-- Perfis
create policy "Perfis visíveis para autenticados" on public.profiles
  for select to authenticated using (true);

create policy "Inserir próprio perfil" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

create policy "Atualizar perfil" on public.profiles
  for update to authenticated using (
    (auth.uid() = id and public.is_active_user()) or public.is_admin()
  );

drop policy if exists "Apagar perfil admin" on public.profiles;
create policy "Apagar perfil admin" on public.profiles
  for delete to authenticated using (
    public.is_admin()
  );
grant delete on table public.profiles to authenticated;

-- Materiais
create policy "Ler materiais" on public.materials
  for select to authenticated using (public.is_active_user());

create policy "Inserir materiais" on public.materials
  for insert to authenticated with check (
    public.is_active_user() and public.current_user_email() = lower(author_email)
  );

create policy "Apagar materiais próprios ou admin" on public.materials
  for delete to authenticated using (
    (public.is_active_user() and public.current_user_email() = lower(author_email))
    or public.is_admin()
  );

-- Fórum
create policy "Ler posts fórum" on public.forum_posts
  for select to authenticated using (public.is_active_user());

create policy "Criar post fórum" on public.forum_posts
  for insert to authenticated with check (
    public.is_active_user() and public.current_user_email() = lower(author_email)
  );

create policy "Votar post fórum" on public.forum_posts
  for update to authenticated using (public.is_active_user());

create policy "Apagar post fórum próprio ou admin" on public.forum_posts
  for delete to authenticated using (
    (public.is_active_user() and public.current_user_email() = lower(author_email))
    or public.is_admin()
  );

-- Respostas do fórum
create policy "Ler respostas fórum" on public.forum_replies
  for select to authenticated using (public.is_active_user());

create policy "Criar resposta fórum" on public.forum_replies
  for insert to authenticated with check (
    public.is_active_user() and public.current_user_email() = lower(author_email)
  );

create policy "Apagar resposta própria ou admin" on public.forum_replies
  for delete to authenticated using (
    (public.is_active_user() and public.current_user_email() = lower(author_email))
    or public.is_admin()
  );

-- Mensagens privadas 1-para-1 (remetente, destinatário ou admin)
create policy "Ler apenas mensagens privadas próprias" on public.private_messages
  for select to authenticated using (
    public.is_active_user() and (
      public.current_user_email() = lower(sender_email)
      or public.current_user_email() = lower(recipient_email)
      or public.is_admin()
    )
  );

create policy "Enviar mensagem privada como próprio remetente" on public.private_messages
  for insert to authenticated with check (
    public.is_active_user() and public.current_user_email() = lower(sender_email)
  );

-- Grupos de chat (grupos abertos visíveis a todos; privados apenas aos membros, criador ou admin)
create policy "Ler grupos" on public.chat_groups
  for select to authenticated using (
    public.is_active_user() and public.can_access_group(id)
  );

drop policy if exists "Criar grupos" on public.chat_groups;
create policy "Criar grupos" on public.chat_groups
  for insert to authenticated with check (
    auth.uid() is not null
  );

create policy "Atualizar grupos admin ou criador" on public.chat_groups
  for update to authenticated using (
    public.is_admin()
    or (public.is_active_user() and public.current_user_email() = lower(created_by))
  );

create policy "Apagar grupos admin ou criador" on public.chat_groups
  for delete to authenticated using (
    public.is_admin()
    or (public.is_active_user() and public.current_user_email() = lower(created_by))
  );

-- Membros dos grupos
create policy "Ler membros de grupo" on public.group_members
  for select to authenticated using (
    public.is_active_user() and public.can_access_group(group_id)
  );

create policy "Adicionar membros de grupo" on public.group_members
  for insert to authenticated with check (
    auth.uid() is not null and public.is_active_user() and (
      public.is_admin()
      or public.current_user_email() = lower(trim(member_email))
      or exists (
        select 1 from public.chat_groups g
        where g.id = group_id and lower(trim(g.created_by)) = public.current_user_email()
      )
    )
  );

create policy "Remover membros de grupo" on public.group_members
  for delete to authenticated using (
    public.is_active_user() and (
      public.is_admin()
      or public.current_user_email() = lower(member_email)
      or exists (
        select 1 from public.chat_groups g
        where g.id = group_id and lower(g.created_by) = public.current_user_email()
      )
    )
  );

-- Mensagens dos grupos (apenas quem tem acesso ao grupo)
create policy "Ler mensagens de grupo" on public.group_messages
  for select to authenticated using (
    public.is_active_user() and public.can_access_group(group_id)
  );

create policy "Enviar mensagem de grupo" on public.group_messages
  for insert to authenticated with check (
    public.is_active_user()
    and public.current_user_email() = lower(sender_email)
    and public.can_access_group(group_id)
  );

create policy "Apagar mensagem de grupo própria ou admin" on public.group_messages
  for delete to authenticated using (
    public.is_admin()
    or (public.is_active_user() and public.current_user_email() = lower(sender_email))
  );

-- Reports / Denúncias
create policy "Ler reports" on public.reports
  for select to authenticated using (
    public.is_active_user() and (
      public.is_admin() or public.current_user_email() = lower(reporter_email)
    )
  );

create policy "Criar report" on public.reports
  for insert to authenticated with check (
    public.is_active_user() and public.current_user_email() = lower(reporter_email)
  );

create policy "Atualizar report admin" on public.reports
  for update to authenticated using (public.is_admin());

create policy "Apagar report admin" on public.reports
  for delete to authenticated using (public.is_admin());

-- Ativar Realtime para todas as tabelas dinâmicas
do $$
begin
  alter publication supabase_realtime add table public.forum_posts;
  alter publication supabase_realtime add table public.materials;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.forum_replies;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.private_messages;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.chat_groups;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.group_members;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.group_messages;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.reports;
exception when duplicate_object then null;
end $$;


-- Garantir que created_by é sempre preenchido automaticamente e remover quaisquer políticas antigas residuais em chat_groups
create or replace function public.set_chat_group_creator()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email text;
begin
  v_email := lower(trim(coalesce(
    nullif(new.created_by, ''),
    nullif(auth.jwt() ->> 'email', ''),
    (select email from public.profiles where id = auth.uid() limit 1),
    ''
  )));
  new.created_by := v_email;
  return new;
end;
$$;

drop trigger if exists trg_set_chat_group_creator on public.chat_groups;
create trigger trg_set_chat_group_creator
  before insert on public.chat_groups
  for each row
  execute function public.set_chat_group_creator();

do $$
declare
  pol record;
begin
  for pol in
    select policyname from pg_policies where schemaname = 'public' and tablename = 'chat_groups'
  loop
    execute format('drop policy if exists %I on public.chat_groups', pol.policyname);
  end loop;
end $$;

create policy "chat_groups_select_policy" on public.chat_groups
  for select to authenticated using (
    public.is_active_user() and public.can_access_group(id)
  );

create policy "chat_groups_insert_policy" on public.chat_groups
  for insert to authenticated with check (
    auth.uid() is not null
  );

create policy "chat_groups_update_policy" on public.chat_groups
  for update to authenticated using (
    public.is_admin()
    or (auth.uid() is not null and lower(trim(created_by)) = public.current_user_email())
  );

create policy "chat_groups_delete_policy" on public.chat_groups
  for delete to authenticated using (
    public.is_admin()
    or (auth.uid() is not null and lower(trim(created_by)) = public.current_user_email())
  );


do $$
declare
  pol record;
begin
  for pol in
    select policyname from pg_policies where schemaname = 'public' and tablename = 'group_members'
  loop
    execute format('drop policy if exists %I on public.group_members', pol.policyname);
  end loop;
end $$;

create policy "group_members_select_policy" on public.group_members
  for select to authenticated using (
    auth.uid() is not null and public.can_access_group(group_id)
  );

create policy "group_members_insert_policy" on public.group_members
  for insert to authenticated with check (
    auth.uid() is not null
  );

create policy "group_members_delete_policy" on public.group_members
  for delete to authenticated using (
    auth.uid() is not null
  );


-- Garantir permissões completas para utilizadores autenticados em chat_groups e group_members
grant select, insert, update, delete on table public.chat_groups to authenticated;
grant select, insert, update, delete on table public.group_members to authenticated;
grant select, insert, update, delete on table public.group_messages to authenticated;
grant usage, select on all sequences in schema public to authenticated;

drop policy if exists "chat_groups_insert_policy" on public.chat_groups;
create policy "chat_groups_insert_policy" on public.chat_groups
  for insert to authenticated
  with check (true);


create or replace function public.is_caloiro()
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
      and lower(trim(coalesce(role, ''))) = 'caloiro'
  );
$$;

grant execute on function public.is_caloiro() to authenticated;

drop policy if exists "chat_groups_insert_policy" on public.chat_groups;
create policy "chat_groups_insert_policy" on public.chat_groups
  for insert to authenticated
  with check (
    auth.uid() is not null and not public.is_caloiro()
  );


do $$
begin
  alter publication supabase_realtime add table public.profiles;
exception when duplicate_object then null;
end $$;


-- Tabela de transações da moeda da aplicação (StubCoins)
create table if not exists public.coin_transactions (
  id bigint generated always as identity primary key,
  sender_email text,
  recipient_email text,
  amount int not null,
  tx_type text not null, -- 'transfer' | 'admin_adjust' | 'shop_frame' | 'daily_reward'
  description text default '',
  created_at timestamptz default now()
);

alter table public.profiles add column if not exists unlocked_frames jsonb default '[]'::jsonb;

alter table public.coin_transactions enable row level security;

drop policy if exists "Ler transacoes relevantes" on public.coin_transactions;
drop policy if exists "Inserir transacoes autenticadas" on public.coin_transactions;

create policy "Ler transacoes relevantes" on public.coin_transactions
  for select to authenticated using (
    auth.uid() is not null and (
      public.is_admin()
      or lower(trim(coalesce(sender_email, ''))) = public.current_user_email()
      or lower(trim(coalesce(recipient_email, ''))) = public.current_user_email()
    )
  );

create policy "Inserir transacoes autenticadas" on public.coin_transactions
  for insert to authenticated with check (
    auth.uid() is not null
  );

grant select, insert on table public.coin_transactions to authenticated;
grant usage, select on all sequences in schema public to authenticated;

do $$
begin
  alter publication supabase_realtime add table public.coin_transactions;
exception when duplicate_object then null;
end $$;


-- Temas desbloqueáveis por compra com StubCoins (novos utilizadores começam apenas com 'default')
alter table public.profiles
  add column if not exists unlocked_themes jsonb default '["default"]'::jsonb;
-- =========================================================
-- ATUALIZAÇÕES: BANNER, VOTOS ÚNICOS NO FÓRUM E PERMISSÕES DE GRUPOS
-- =========================================================
alter table public.profiles add column if not exists banner_url text default '';

create table if not exists public.forum_post_votes (
  id bigint generated always as identity primary key,
  post_id bigint references public.forum_posts on delete cascade not null,
  voter_email text not null,
  created_at timestamptz default now(),
  unique(post_id, voter_email)
);

alter table public.forum_post_votes enable row level security;

drop policy if exists "Ler votos forum" on public.forum_post_votes;
create policy "Ler votos forum" on public.forum_post_votes
  for select to authenticated using (public.is_active_user());

drop policy if exists "Votar uma vez" on public.forum_post_votes;
create policy "Votar uma vez" on public.forum_post_votes
  for insert to authenticated with check (
    public.is_active_user() and public.current_user_email() = lower(trim(voter_email))
  );

drop policy if exists "Retirar voto" on public.forum_post_votes;
create policy "Retirar voto" on public.forum_post_votes
  for delete to authenticated using (
    public.is_active_user() and public.current_user_email() = lower(trim(voter_email))
  );

grant select, insert, delete on table public.forum_post_votes to authenticated;

do $$
begin
  alter publication supabase_realtime add table public.forum_post_votes;
exception when duplicate_object then null;
end $$;

drop policy if exists "Apagar post fórum próprio ou admin" on public.forum_posts;
create policy "Apagar post fórum próprio ou admin" on public.forum_posts
  for delete to authenticated using (
    public.is_admin()
    or (public.is_active_user() and public.current_user_email() = lower(trim(author_email)))
  );

drop policy if exists "chat_groups_delete_policy" on public.chat_groups;
create policy "chat_groups_delete_policy" on public.chat_groups
  for delete to authenticated using (
    public.is_admin()
    or (public.is_active_user() and public.current_user_email() = lower(trim(created_by)))
  );

drop policy if exists "group_members_insert_policy" on public.group_members;
create policy "group_members_insert_policy" on public.group_members
  for insert to authenticated with check (
    public.is_admin()
    or exists (
      select 1 from public.chat_groups g
      where g.id = group_id
        and lower(trim(g.created_by)) = public.current_user_email()
    )
  );

drop policy if exists "group_members_delete_policy" on public.group_members;
create policy "group_members_delete_policy" on public.group_members
  for delete to authenticated using (
    public.is_admin()
    or exists (
      select 1 from public.chat_groups g
      where g.id = group_id
        and lower(trim(g.created_by)) = public.current_user_email()
    )
  );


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
