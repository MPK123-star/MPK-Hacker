
# MPK-Hacker

A gaming resource website built with Cloudflare Pages, Cloudflare R2 and Supabase.

## Features
- Public gaming resource listings
- Admin login
- Admin file uploads
- Free downloads
- Responsive design
- APK, ZIP and configuration file support

## Services required
- GitHub
- Cloudflare Pages
- Cloudflare R2
- Supabase

## Setup
1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL Editor.
3. Create an R2 bucket named `mpk-hacker-files`.
4. Connect this repository to Cloudflare Pages.
5. Add the required environment variables and R2 binding.
6. Configure the Supabase project URL and anon key in `public/config.js`.

Never expose the Supabase service-role key in public files.

Only upload files you own or have permission to distribute.

