-- Online-Widerrufsfunktion (/widerruf): neuer Anfragetyp „widerruf“
alter table public.so_anfragen drop constraint if exists so_anfragen_typ_check;
alter table public.so_anfragen add constraint so_anfragen_typ_check
  check (typ in ('antrag', 'kostenrahmen', 'nachricht', 'checkliste_pdf', 'widerruf'));
