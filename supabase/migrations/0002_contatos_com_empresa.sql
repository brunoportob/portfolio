-- Formulário com empresa, telefone e e-mail separados, e tipo de projeto "outro" descrito.
-- Rode depois do 0001_contatos.sql. A coluna "contato" sai: o site nunca chegou a gravar nela.

alter table public.contatos
  add column if not exists empresa text check (char_length(btrim(empresa)) between 1 and 120),
  add column if not exists telefone text not null check (char_length(btrim(telefone)) between 8 and 30),
  add column if not exists email text not null check (char_length(email) <= 150 and email like '%_@_%'),
  add column if not exists assunto_outro text check (char_length(btrim(assunto_outro)) between 2 and 100),
  drop column if exists contato;

alter table public.contatos drop constraint if exists contatos_assunto_check;
alter table public.contatos add constraint contatos_assunto_check
  check (assunto in ('sistema', 'aplicativo', 'site', 'ia', 'orientacao', 'outro'));

grant insert (empresa, telefone, email, assunto_outro) on public.contatos to anon;
