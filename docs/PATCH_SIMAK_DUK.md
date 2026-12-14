# Patch SIMAK — Kirim Data DUK ke Web DOSMAN

File: `app/Http/Controllers/Api/WebDosmanIntegrationController.php`
Method: `staffDirectory()`

Web DOSMAN butuh 3 field tambahan agar bisa mengurutkan guru/pegawai
menurut **DUK** (Daftar Urut Kepangkatan) dan jabatan struktural.
Seluruh field sudah ada di tabel `users` SIMAK:
`rank_grade`, `employment_status`, `tmt_date`, `position`.

## Perubahan 1 — tambah kolom pada `select()`

```php
$query = User::query()
    ->whereIn('role', ['guru', 'pegawai'])
    ->select([
        'id', 'name', 'role', 'nip', 'photo', 'subject',
        'position', 'work_unit',
        'rank_grade', 'employment_status', 'tmt_date', // ← tambahan DUK
    ])
    ->orderBy('name');
```

## Perubahan 2 — tambah field pada payload hasil `map()`

Di dalam blok `return [ ... ]` milik `$staff = $query->get()->map(...)`,
tepat **sebelum** baris `'nip_birth_year' => $nipBirthYear,`:

```php
return [
    'external_id' => (string) $user->id,
    'name' => trim((string) $user->name),
    'category' => $category,
    'subject' => $subjectText,
    'position' => trim((string) ($user->position ?? '')),

    // --- Data DUK (Daftar Urut Kepangkatan) ---
    'rank_grade' => trim((string) ($user->rank_grade ?? '')) ?: null,
    'employment_status' => trim((string) ($user->employment_status ?? '')) ?: null,
    'tmt_date' => $user->tmt_date instanceof \DateTimeInterface
        ? $user->tmt_date->format('Y-m-d')
        : (trim((string) ($user->tmt_date ?? '')) ?: null),

    'nip_birth_year' => $nipBirthYear,
    'photo_key' => $photoKey !== '' ? $photoKey : null,
    'photo_url' => $photoKey !== '' ? $user->photo_url : null,
];
```

## Catatan

- `tmt_date` sudah di-cast sebagai `date` di `app/Models/User.php`
  (`'tmt_date' => 'date'`), sehingga otomatis berupa `Carbon` dan aman
  dipanggil `->format('Y-m-d')`.
- Web DOSMAN tetap kompatibel bila field ini belum dikirim: field hanya
  opsional pada `SimakStaffItem`, dan nilai lama di database tidak ditimpa
  dengan string kosong.
- Setelah patch diterapkan di SIMAK, jalankan **Sinkronisasi Data Guru &
  Pegawai** di panel admin Web DOSMAN untuk menarik data DUK.

## Verifikasi cepat

```bash
curl -H "X-Integration-Key: <API_KEY>" \
     https://<host-simak>/api/v1/integration/web-dosman/staff
```

Pastikan setiap item memiliki `rank_grade`, `employment_status`, dan
`tmt_date` (boleh `null` bila datanya belum diisi di SIMAK).
