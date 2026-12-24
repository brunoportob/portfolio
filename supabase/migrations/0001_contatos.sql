-- Contatos enviados pelo formulário do portfolio.
-- O visitante só consegue inserir: ler, alterar e apagar ficam para o painel do Supabase.

create table if not exists public.contatos (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  nome text not null check (char_length(btrim(nome)) between 2 and 100),
  contato text not null check (char_length(btrim(contato)) between 5 and 150),
  assunto text not null check (assunto in ('sistema', 'aplicativo', 'site', 'ia', 'outro')),
  mensagem text not null check (char_length(btrim(mensagem)) between 10 and 2000),
  idioma text not null default 'pt-br' check (idioma in ('pt-br', 'en')),
  respondido boolean not null default false
);

alter table public.contatos enable row level security;

revoke all on public.contatos from anon, authenticated;
grant insert (nome, contato, assunto, mensagem, idioma) on public.contatos to anon;

drop policy if exists "Visitante envia contato" on public.contatos;
create policy "Visitante envia contato" on public.contatos for insert to anon with check (true);

-- Freio contra robôs: no máximo 30 contatos por hora, somando todos os visitantes
create or replace function public.limitar_contatos() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.contatos where criado_em > now() - interval '1 hour') >= 30 then
    raise exception 'Muitos contatos em pouco tempo';
  end if;
  return new;
end;
$$;
revoke all on function public.limitar_contatos() from public, anon, authenticated;

drop trigger if exists limitar_contatos on public.contatos;
create trigger limitar_contatos before insert on public.contatos
  for each row execute function public.limitar_contatos();
