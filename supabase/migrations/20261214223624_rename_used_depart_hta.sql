-- A separate rename avoids changing names when an older client reorders or toggles a departure.
create function public.rename_depart_hta_by_admin(p_id uuid, p_previous text, p_name text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  old_name text;
  new_name text := trim(p_name);
begin
  if public.is_admin() is not true then
    raise exception 'Accès réservé aux administrateurs.' using errcode = '42501';
  end if;
  if new_name is null or length(new_name) not between 2 and 160 then
    raise exception 'Le nom doit contenir entre 2 et 160 caractères.';
  end if;

  select name into old_name from public.depart_hta_options where id = p_id for update;
  if not found or trim(old_name) is distinct from trim(p_previous) then
    raise exception 'Ce départ a été modifié. Actualisez la liste.';
  end if;
  if old_name = new_name then return; end if;

  -- Do not merge with a historical label that has no corresponding option.
  if lower(trim(old_name)) <> lower(new_name) and exists (
    select from public.incidents where lower(trim(depart_hta)) = lower(new_name)
  ) then
    raise exception 'Ce nom est déjà utilisé par des incidents.';
  end if;
  update public.depart_hta_options set name = new_name, updated_at = now() where id = p_id;
  update public.incidents set depart_hta = new_name
    where lower(trim(depart_hta)) = lower(trim(old_name));
exception when unique_violation then
  raise exception 'Ce nom de départ existe déjà.';
end;
$$;
revoke all on function public.rename_depart_hta_by_admin(uuid,text,text) from public, anon;
grant execute on function public.rename_depart_hta_by_admin(uuid,text,text) to authenticated;

-- Correct only the exact seeded name. Preserve the option ID and all other routes.
do $$
declare
  source_name constant text := 'Sidi bennou - Sidi Smail';
  target_name constant text := 'Sidi Bennour';
begin
  update public.depart_hta_options set name = target_name, updated_at = now()
    where name = source_name;
  if found then
    if exists (select from public.incidents where lower(trim(depart_hta)) = lower(target_name)) then
      raise exception 'La destination est déjà utilisée. Vérifiez les incidents avant de renommer.';
    end if;
    update public.incidents set depart_hta = target_name
      where lower(trim(depart_hta)) = lower(source_name);
  end if;
end;
$$;
