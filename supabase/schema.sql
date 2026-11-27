-- Painel de Clientes: estrutura do banco (cole no "SQL Editor" do Supabase e clique em Run)

create table if not exists public.docs (
  col        text        not null,
  id         text        not null,
  data       jsonb       not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (col, id)
);

-- Segurança: só usuários logados leem e gravam. Visitantes anônimos não acessam nada.
alter table public.docs enable row level security;
revoke all on table public.docs from anon;

drop policy if exists "docs_somente_logados" on public.docs;
create policy "docs_somente_logados" on public.docs
  for all to authenticated using (true) with check (true);

-- Atualização em tempo real entre computador e celular
do $$
begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null;
end $$;
