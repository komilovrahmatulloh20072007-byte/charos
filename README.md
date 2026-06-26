# Charos Love

Static + Supabase REST API romantik web loyiha.

## Local run

```bash
bun i
bun run dev
```

Ochish:

```txt
http://localhost:3000
http://localhost:3000/admin
```

Admin parol: `0009`

## Supabase SQL

```sql
drop table if exists love_answers cascade;

create table love_answers (
  id bigint generated always as identity primary key,
  answers jsonb not null,
  created_at timestamptz default now()
);

alter table love_answers enable row level security;

drop policy if exists "allow_insert" on love_answers;
drop policy if exists "allow_select" on love_answers;
drop policy if exists "allow_update" on love_answers;
drop policy if exists "allow_delete" on love_answers;

create policy "allow_insert"
on love_answers
for insert
to anon
with check (true);

create policy "allow_select"
on love_answers
for select
to anon
using (true);

create policy "allow_update"
on love_answers
for update
to anon
using (true)
with check (true);

create policy "allow_delete"
on love_answers
for delete
to anon
using (true);
```

## Config

`config.js` ichida:

```js
window.CHAROS_CONFIG = {
  SUPABASE_URL: "https://gnwidoipumwcwyfddobo.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_GGklfSNK_xtApiOmQeIh5w_VXGo6xsp",
  ADMIN_PASSWORD: "0009"
};
```

`.env.example` ham bor:

```env
NEXT_PUBLIC_SUPABASE_URL=https://gnwidoipumwcwyfddobo.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_GGklfSNK_xtApiOmQeIh5w_VXGo6xsp
ADMIN_PASSWORD=0009
```

Static versiyada Vercel env shart emas, chunki frontend `config.js`dan o‘qiydi.

## Video

Video joyi tayyor:

```txt
assets/video/vd.mp4
```

O‘zingning 9:16 videongni shu nom bilan almashtir.

## Vercel deploy

Vercel static deploy qiladi. Serverless API yo‘q, Express yo‘q, dotenv yo‘q.

`vercel.json`:

```json
{
  "rewrites": [
    { "source": "/admin", "destination": "/admin.html" }
  ]
}
```

## GitHub push

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin REPO_LINK
git push -u origin main
```

Agar git PATH ishlamasa:

```powershell
& "C:\Program Files\Git\cmd\git.exe" init
& "C:\Program Files\Git\cmd\git.exe" add .
& "C:\Program Files\Git\cmd\git.exe" commit -m "Initial commit"
& "C:\Program Files\Git\cmd\git.exe" branch -M main
& "C:\Program Files\Git\cmd\git.exe" remote add origin REPO_LINK
& "C:\Program Files\Git\cmd\git.exe" push -u origin main
```

## Duplicate himoya

Final bosilganda `localStorage` ichida `charosLoveAlreadySent_v3` saqlanadi. Shu sabab qayta-qayta bosilganda yangi record ochilmaydi.

Test qilish uchun browser console:

```js
localStorage.removeItem("charosLoveAlreadySent_v3");
localStorage.removeItem("charosLoveSentId_v3");
```
