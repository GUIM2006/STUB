-- =========================================================
-- SCRIPT SQL PARA SUPABASE (TABELAS + ROW LEVEL SECURITY)
-- =========================================================

create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text unique not null,
  name text not null,
  course text default 'Ensino Superior',
  bio text default '',
  role text default 'Estudante',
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

alter table public.profiles enable row level security;
alter table public.materials enable row level security;
alter table public.forum_posts enable row level security;
alter table public.forum_replies enable row level security;
alter table public.private_messages enable row level security;

-- Perfis
create policy "Perfis visíveis para autenticados" on public.profiles
  for select to authenticated using (true);
create policy "Inserir próprio perfil" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
create policy "Atualizar perfil" on public.profiles
  for update to authenticated using (
    auth.uid() = id or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.role = 'Administrador'
    )
  );

-- Materiais (links do Google Drive)
create policy "Ler materiais" on public.materials
  for select to authenticated using (true);
create policy "Inserir materiais" on public.materials
  for insert to authenticated with check (true);
create policy "Apagar materiais próprios ou admin" on public.materials
  for delete to authenticated using (
    auth.jwt() ->> 'email' = author_email or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.role = 'Administrador'
    )
  );

-- Fórum
create policy "Ler posts fórum" on public.forum_posts
  for select to authenticated using (true);
create policy "Criar post fórum" on public.forum_posts
  for insert to authenticated with check (true);
create policy "Votar post fórum" on public.forum_posts
  for update to authenticated using (true);
create policy "Apagar post fórum próprio ou admin" on public.forum_posts
  for delete to authenticated using (
    auth.jwt() ->> 'email' = author_email or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.role = 'Administrador'
    )
  );

-- Respostas do fórum
create policy "Ler respostas fórum" on public.forum_replies
  for select to authenticated using (true);
create policy "Criar resposta fórum" on public.forum_replies
  for insert to authenticated with check (true);
create policy "Apagar resposta própria ou admin" on public.forum_replies
  for delete to authenticated using (
    auth.jwt() ->> 'email' = author_email or exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.role = 'Administrador'
    )
  );

-- Mensagens privadas 1-para-1 (apenas remetente ou destinatário)
create policy "Ler apenas mensagens privadas próprias" on public.private_messages
  for select to authenticated using (
    lower(auth.jwt() ->> 'email') = lower(sender_email)
    or lower(auth.jwt() ->> 'email') = lower(recipient_email)
  );
create policy "Enviar mensagem privada como próprio remetente" on public.private_messages
  for insert to authenticated with check (
    lower(auth.jwt() ->> 'email') = lower(sender_email)
  );
