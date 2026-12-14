import {
  compareStaffDuk,
  formatRankGrade,
  parsePositionOrder,
  parseRankGradeOrder,
  parseTmtDate,
} from '../src/lib/duk';

let failed = 0;
function check(label: string, actual: unknown, expected: unknown) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}  →  ${JSON.stringify(actual)}${
    ok ? '' : ` (expected ${JSON.stringify(expected)})`
  }`);
}

console.log('--- parseRankGradeOrder ---');
check('IV/a', parseRankGradeOrder('IV/a'), 13);
check('Pembina (IV/a)', parseRankGradeOrder('Pembina (IV/a)'), 13);
check('III d', parseRankGradeOrder('III d'), 12);
check('Golongan III/c', parseRankGradeOrder('Golongan III/c'), 11);
check('4a', parseRankGradeOrder('4a'), 13);
check('I/a', parseRankGradeOrder('I/a'), 1);
check('Penata Muda Tk. I', parseRankGradeOrder('Penata Muda Tk. I'), 10);
check('Pembina Utama Muda', parseRankGradeOrder('Pembina Utama Muda'), 15);
check('Pembina', parseRankGradeOrder('Pembina'), 13);
check('kosong', parseRankGradeOrder(''), 0);
check('ngawur', parseRankGradeOrder('abc'), 0);

console.log('\n--- formatRankGrade ---');
check('format IV/a', formatRankGrade('Pembina (IV/a)'), 'IV/a');
check('format 3c', formatRankGrade('3c'), 'III/c');

console.log('\n--- parsePositionOrder ---');
check('Kepala Sekolah', parsePositionOrder('Kepala Sekolah'), 1);
check('Analis SDM', parsePositionOrder('Analis SDM'), 2);
check('Wakasek Kurikulum', parsePositionOrder('Wakil Kepala Sekolah Bidang Kurikulum'), 3);
check('Kepala Tata Usaha', parsePositionOrder('Kepala Tata Usaha'), 4);
check('guru tanpa jabatan', parsePositionOrder('', 'guru'), 6);
check('pegawai tanpa jabatan', parsePositionOrder('', 'pegawai'), 7);
check('Wali Kelas (bukan struktural)', parsePositionOrder('Wali Kelas XI IPA 1', 'guru'), 6);

console.log('\n--- parseTmtDate ---');
check('ISO', parseTmtDate('2010-04-01')?.getFullYear(), 2010);
check('DD-MM-YYYY', parseTmtDate('01-04-2010')?.getMonth(), 3);
check('kosong', parseTmtDate(''), null);

console.log('\n--- compareStaffDuk ---');
const rows = [
  { name: 'Guru Muda', category: 'guru', rankGrade: 'III/a', tmtDate: '2015-01-01', birthYear: 1985 },
  { name: 'Kepala Sekolah', category: 'guru', position: 'Kepala Sekolah', rankGrade: 'IV/b', tmtDate: '1998-01-01', birthYear: 1968 },
  { name: 'Analis SDM', category: 'pegawai', position: 'Analis SDM', rankGrade: 'III/a', tmtDate: '2018-01-01', birthYear: 1990 },
  { name: 'Wakasek', category: 'guru', position: 'Wakil Kepala Sekolah', rankGrade: 'IV/a', tmtDate: '2002-01-01', birthYear: 1972 },
  { name: 'Guru Senior', category: 'guru', rankGrade: 'IV/a', tmtDate: '2005-01-01', birthYear: 1975 },
  { name: 'Staf TU', category: 'pegawai', position: 'Kepala Tata Usaha', rankGrade: 'III/c', tmtDate: '1999-01-01', birthYear: 1970 },
  { name: 'Guru Golongan Rendah', category: 'guru', rankGrade: 'II/c', tmtDate: '2020-01-01', birthYear: 1992 },
];
const sorted = [...rows].sort(compareStaffDuk).map((r) => r.name);
check('urutan DUK', sorted, [
  'Kepala Sekolah',
  'Analis SDM',
  'Wakasek',
  'Guru Senior',
  'Guru Muda',
  'Guru Golongan Rendah',
  'Staf TU',
]);

console.log('\n--- sortOrder sebagai cadangan ---');
const tie = [
  { name: 'Budi', category: 'guru', sortOrder: 2 },
  { name: 'Ani', category: 'guru', sortOrder: 1 },
];
check('sortOrder menang atas nama', [...tie].sort(compareStaffDuk).map((r) => r.name), ['Ani', 'Budi']);

const noRank = [
  { name: 'Punya Golongan', category: 'guru', rankGrade: 'III/a', tmtDate: '2010-01-01' },
  { name: 'Tanpa Golongan', category: 'guru', tmtDate: '2000-01-01' },
];
check(
  'golongan tidak diketahui ditaruh belakang',
  [...noRank].sort(compareStaffDuk).map((r) => r.name),
  ['Punya Golongan', 'Tanpa Golongan']
);

const tmt = [
  { name: 'TMT Baru', category: 'guru', rankGrade: 'III/a', tmtDate: '2015-01-01' },
  { name: 'TMT Lama', category: 'guru', rankGrade: 'III/a', tmtDate: '2005-01-01' },
];
check('TMT lebih awal dulu', [...tmt].sort(compareStaffDuk).map((r) => r.name), ['TMT Lama', 'TMT Baru']);

const rank = [
  { name: 'Golongan Rendah', category: 'guru', rankGrade: 'III/a' },
  { name: 'Golongan Tinggi', category: 'guru', rankGrade: 'IV/c' },
];
check(
  'golongan tinggi dulu',
  [...rank].sort(compareStaffDuk).map((r) => r.name),
  ['Golongan Tinggi', 'Golongan Rendah']
);

console.log(failed === 0 ? '\nSemua pengujian LULUS.' : `\n${failed} pengujian GAGAL.`);
process.exit(failed === 0 ? 0 : 1);
