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
