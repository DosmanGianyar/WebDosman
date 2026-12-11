# Aturan Agen AI (Antigravity / Gemini / Claude / Cursor)

> File ini berlaku untuk SEMUA PC tempat project ini dikerjakan.
> Ikut ter-commit ke Git agar konsisten di mana pun.

## 1. WAJIB: `git pull` di awal setiap sesi

Pemilik project bekerja dari **banyak PC**. Sebelum melakukan apa pun
(membaca, mengedit, build, atau commit) pada sesi baru:

1. Jalankan `git pull --rebase --autostash` di root repository ini.
2. Jika ada konflik, **berhenti** dan laporkan ke pengguna — jangan
   menimpa perubahan dari PC lain.
3. Setelah selesai bekerja, commit & `git push` agar PC lain mendapat
   versi terbaru.

## 2. Skill yang tersedia di project ini

- `.agents/skills/prompt-master/` — membuat/memperbaiki prompt untuk
  tool AI lain (LLM, Cursor, Midjourney, coding agent, dll.).
  Sumber: https://github.com/nidhinjs/prompt-master
- `.agents/skills/find-skills/` — mencari & merekomendasikan agent skill
  dari direktori `skills.sh` (`npx skills find`).
  Sumber: https://github.com/vercel-labs/skills
- `.agents/skills/seo-audit/` — audit SEO menyeluruh (technical SEO,
  metadata, crawlability, heading, internal linking).
  Sumber: https://github.com/coreyhaines31/marketingskills
- `.agents/skills/web-quality-audit/` — audit kualitas web standar
  Lighthouse (SEO, Core Web Vitals, Accessibility, Best Practices).
  Sumber: https://github.com/addyosmani/web-quality-skills

## 3. Gaya komunikasi

- Jawab dalam Bahasa Indonesia, ringkas.
