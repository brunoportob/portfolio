-- O portfolio passa a usar o projeto Yggdrasil, no schema próprio. Substitui a 0001 e a 0002,
-- que eram do projeto antigo. Depois de rodar, exponha "portfolio" em Data API > Exposed schemas.
-- O visitante só consegue inserir: ler, alterar e apagar ficam para o painel do Supabase.

create schema portfolio;
comment on schema portfolio is 'Portfolio: contatos do site';

create table portfolio.contatos (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  nome text not null check (char_length(btrim(nome)) between 2 and 100),
  empresa text check (char_length(btrim(empresa)) between 1 and 120),
  telefone text not null check (char_length(btrim(telefone)) between 8 and 30),
  email text not null check (char_length(email) <= 150 and email like '%_@_%'),
  assunto text not null check (assunto in ('sistema', 'aplicativo', 'site', 'ia', 'orientacao', 'outro')),
  assunto_outro text check (char_length(btrim(assunto_outro)) between 2 and 100),
  mensagem text not null check (char_length(btrim(mensagem)) between 10 and 2000),
  idioma text not null default 'pt-br' check (idioma in ('pt-br', 'en')),
  respondido boolean not null default false
);

alter table portfolio.contatos enable row level security;
create policy "Visitante envia contato" on portfolio.contatos for insert to anon with check (true);

grant usage on schema portfolio to anon;
grant insert (nome, empresa, telefone, email, assunto, assunto_outro, mensagem, idioma)
  on portfolio.contatos to anon;

-- Freio contra robôs: no máximo 30 contatos por hora, somando todos os visitantes
create function portfolio.limitar_contatos() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from portfolio.contatos where criado_em > now() - interval '1 hour') >= 30 then
    raise exception 'Muitos contatos em pouco tempo';
  end if;
  return new;
end;
$$;
revoke all on function portfolio.limitar_contatos() from public;

create trigger limitar_contatos before insert on portfolio.contatos
  for each row execute function portfolio.limitar_contatos();
