import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import QRCode from 'qrcode';
import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';
import type { CertificateLayoutConfig } from '@/lib/competitionEvents';

const MM_TO_PT = 72 / 25.4;

function parseHexColor(hex: string) {
  const clean = String(hex || '#0f172a').replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) {
    return rgb(0.06, 0.09, 0.16);
  }
  return rgb(r / 255, g / 255, b / 255);
}

/**
 * Konversi path publik `/uploads/...` atau `/images/...` ke path absolut filesystem secara aman.
 */
function resolveLocalPublicAsset(assetUrl?: string | null): string | null {
  const url = String(assetUrl || '').trim();
  if (!url) return null;
  if (url.startsWith('/uploads/')) {
    const uploadRoot = process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'uploads');
    const rel = url.slice('/uploads/'.length).replace(/^\/+/, '');
    const resolved = path.resolve(uploadRoot, rel);
    if (!resolved.startsWith(path.resolve(uploadRoot))) return null;
    return resolved;
  }
  if (url.startsWith('/images/')) {
    const publicRoot = path.join(process.cwd(), 'public');
    const rel = url.split('?')[0].replace(/^\/+/, '');
    const resolved = path.resolve(publicRoot, rel);
    if (!resolved.startsWith(path.resolve(publicRoot))) return null;
    return resolved;
  }
  return null;
}

async function embedImageFromUrl(pdfDoc: PDFDocument, assetUrl?: string | null) {
  const filePath = resolveLocalPublicAsset(assetUrl);
  if (!filePath) return null;
  try {
    const raw = await fs.readFile(filePath);
    const pngBuf = await sharp(raw).png().toBuffer();
    return await pdfDoc.embedPng(pngBuf);
  } catch {
    return null;
  }
}

function sanitizePdfText(text: string): string {
  // StandardFonts pdf-lib memakai WinAnsi; bersihkan karakter non-WinAnsi agar tidak throw
  return String(text || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapTextToWidth(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const words = sanitizePdfText(text).split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

export interface CertificateRenderInput {
  eventName: string;
  eventSlug: string;
  backgroundUrl?: string | null;
  pageSize?: string;
  orientation?: string;
  layout: CertificateLayoutConfig;
  values: {
    NAMA: string;
    NISN: string;
    NAMA_TIM: string;
    ASAL_SEKOLAH: string;
    CABANG_LOMBA: string;
    PREDIKAT: string;
    NO_SERTIFIKAT: string;
    TANGGAL: string;
  };
  verifyUrl: string;
}

/**
 * Menghasilkan PDF E-Sertifikat siap cetak dengan gambar latar, teks terposisi, dan QR Verifikasi.
 */
export async function generateCertificatePdf(input: CertificateRenderInput): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Sertifikat ${input.eventName} - ${input.values.NAMA}`);
  pdfDoc.setAuthor('SMA Negeri 1 Gianyar (DOSMAN)');

  const isLandscape = (input.orientation || 'landscape') !== 'portrait';
  const baseW = 210 * MM_TO_PT;
  const baseH = 297 * MM_TO_PT;
  const pageW = isLandscape ? baseH : baseW;
  const pageH = isLandscape ? baseW : baseH;
  const page = pdfDoc.addPage([pageW, pageH]);

  const fonts: Record<string, PDFFont> = {
    sans: await pdfDoc.embedFont(StandardFonts.Helvetica),
    sans_bold: await pdfDoc.embedFont(StandardFonts.HelveticaBold),
    serif: await pdfDoc.embedFont(StandardFonts.TimesRoman),
    serif_bold: await pdfDoc.embedFont(StandardFonts.TimesRomanBold),
  };

  // 1. Background image atau bingkai elegan bawaan jika belum upload template
  const bgImage = await embedImageFromUrl(pdfDoc, input.backgroundUrl);
  if (bgImage) {
    page.drawImage(bgImage, { x: 0, y: 0, width: pageW, height: pageH });
  } else {
    page.drawRectangle({ x: 0, y: 0, width: pageW, height: pageH, color: rgb(0.99, 0.99, 0.97) });
    page.drawRectangle({
      x: 24,
      y: 24,
      width: pageW - 48,
      height: pageH - 48,
      borderColor: rgb(0.06, 0.19, 0.36),
      borderWidth: 4,
    });
    page.drawRectangle({
      x: 34,
      y: 34,
      width: pageW - 68,
      height: pageH - 68,
      borderColor: rgb(0.82, 0.65, 0.22),
      borderWidth: 1.5,
    });

    const headerTitle = sanitizePdfText('SERTIFIKAT PENGHARGAAN');
    const titleSize = 26;
    const titleW = fonts.serif_bold.widthOfTextAtSize(headerTitle, titleSize);
    page.drawText(headerTitle, {
      x: (pageW - titleW) / 2,
      y: pageH - 110,
      size: titleSize,
      font: fonts.serif_bold,
      color: rgb(0.06, 0.19, 0.36),
    });

    const sub = sanitizePdfText(input.eventName.toUpperCase());
    const subSize = 13;
    const subW = fonts.sans_bold.widthOfTextAtSize(sub, subSize);
    page.drawText(sub, {
      x: (pageW - subW) / 2,
      y: pageH - 134,
      size: subSize,
      font: fonts.sans_bold,
      color: rgb(0.72, 0.5, 0.1),
    });
  }

  // 2. Render seluruh field teks sesuai koordinat persentase
  for (const field of input.layout.fields) {
    if (!field.enabled) continue;
    const rawValue = String(input.values[field.key] || '').trim();
    if (!rawValue) continue;

    let display = `${field.prefix || ''}${rawValue}`;
    if (field.uppercase) {
      display = display.toUpperCase();
    }
    display = sanitizePdfText(display);
    if (!display) continue;

    const font = fonts[field.fontStyle] || fonts.sans;
    let fontSize = field.fontSize;
    const maxWidth = pageW * 0.84;

    // Auto-shrink bila nama terlalu panjang agar tetap rapi 1 baris
    let textWidth = font.widthOfTextAtSize(display, fontSize);
    while (textWidth > maxWidth && fontSize > 9) {
      fontSize -= 1;
      textWidth = font.widthOfTextAtSize(display, fontSize);
    }

    const anchorX = (field.xPct / 100) * pageW;
    const drawY = pageH - (field.yPct / 100) * pageH - fontSize * 0.35;
    let drawX = anchorX;
    if (field.align === 'center') {
      drawX = anchorX - textWidth / 2;
    } else if (field.align === 'right') {
      drawX = anchorX - textWidth;
    }

    page.drawText(display, {
      x: Math.max(20, Math.min(pageW - textWidth - 20, drawX)),
      y: Math.max(20, Math.min(pageH - 20, drawY)),
      size: fontSize,
      font,
      color: parseHexColor(field.color),
    });
  }

  // 3. Render QR Code Verifikasi Keaslian Sertifikat
  if (input.layout.qr.enabled && input.verifyUrl) {
    const qrBuf = await QRCode.toBuffer(input.verifyUrl, {
      type: 'png',
      width: 260,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    });
    const qrImg = await pdfDoc.embedPng(qrBuf);
    const sizePt = input.layout.qr.sizeMm * MM_TO_PT;
    const centerX = (input.layout.qr.xPct / 100) * pageW;
    const centerY = pageH - (input.layout.qr.yPct / 100) * pageH;
    const qrX = Math.max(16, Math.min(pageW - sizePt - 16, centerX - sizePt / 2));
    const qrY = Math.max(20, Math.min(pageH - sizePt - 16, centerY - sizePt / 2));

    page.drawRectangle({
      x: qrX - 3,
      y: qrY - 3,
      width: sizePt + 6,
      height: sizePt + 6,
      color: rgb(1, 1, 1),
      borderColor: rgb(0.82, 0.86, 0.91),
      borderWidth: 0.8,
    });
    page.drawImage(qrImg, { x: qrX, y: qrY, width: sizePt, height: sizePt });

    if (input.layout.qr.showCaption) {
      const cap = 'Scan verifikasi';
      const capW = fonts.sans.widthOfTextAtSize(cap, 7.5);
      page.drawText(cap, {
        x: qrX + (sizePt - capW) / 2,
        y: qrY - 12,
        size: 7.5,
        font: fonts.sans,
        color: rgb(0.35, 0.42, 0.5),
      });
    }
  }

  return pdfDoc.save();
}

export interface RegistrationProofInput {
  eventName: string;
  eventTagline?: string;
  eventYear: number;
  eventLogoUrl?: string | null;
  venue?: string;
  eventDateText?: string;
  registrationNo: string;
  branchName: string;
  branchCode: string;
  branchLevel: string;
  participantType: string;
  teamName?: string;
  nisn: string;
  fullName: string;
  schoolName: string;
  gradeLevel?: string;
  phone?: string;
  email?: string;
  photoUrl?: string | null;
  status: string;
  paymentStatus: string;
  feeAmount: number;
  registeredAtText: string;
  members: Array<{ nisn: string; fullName: string; gradeLevel?: string }>;
  lookupUrl: string;
}

/**
 * Menghasilkan PDF Bukti Pendaftaran / Kartu Peserta resmi dengan pas foto, data tim, & QR Code.
 */
export async function generateRegistrationProofPdf(
  input: RegistrationProofInput
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Bukti Pendaftaran ${input.eventName} - ${input.registrationNo}`);
  pdfDoc.setAuthor('SMA Negeri 1 Gianyar (DOSMAN)');

  const pageW = 210 * MM_TO_PT;
  const pageH = 297 * MM_TO_PT;
  const page = pdfDoc.addPage([pageW, pageH]);

  const fontReg = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const navy = rgb(0.05, 0.16, 0.32);
  const gold = rgb(0.83, 0.65, 0.2);
  const slate = rgb(0.28, 0.34, 0.42);
  const dark = rgb(0.07, 0.1, 0.16);
  const border = rgb(0.84, 0.87, 0.92);

  // Header Banner
  const headerH = 104;
  page.drawRectangle({ x: 0, y: pageH - headerH, width: pageW, height: headerH, color: navy });
  page.drawRectangle({ x: 0, y: pageH - headerH - 4, width: pageW, height: 4, color: gold });

  const schoolLogo =
    (await embedImageFromUrl(pdfDoc, input.eventLogoUrl)) ||
    (await embedImageFromUrl(pdfDoc, '/images/logo-dosman.webp'));
  if (schoolLogo) {
    page.drawImage(schoolLogo, {
      x: 38,
      y: pageH - headerH + 18,
      width: 66,
      height: 66,
    });
  }

  const textStartX = schoolLogo ? 118 : 42;
  page.drawText('SMA NEGERI 1 GIANYAR (DOSMAN)', {
    x: textStartX,
    y: pageH - 34,
    size: 10,
    font: fontBold,
    color: rgb(0.95, 0.85, 0.56),
  });
  page.drawText(sanitizePdfText(input.eventName.toUpperCase()).slice(0, 48), {
    x: textStartX,
    y: pageH - 58,
    size: 18,
    font: fontBold,
    color: rgb(1, 1, 1),
  });
  page.drawText('BUKTI PENDAFTARAN & KARTU PESERTA RESMI', {
    x: textStartX,
    y: pageH - 78,
    size: 10.5,
    font: fontReg,
    color: rgb(0.85, 0.91, 0.98),
  });

  // Status & Nomor Peserta Strip
  let cursorY = pageH - headerH - 36;
  page.drawRectangle({
    x: 38,
    y: cursorY - 40,
    width: pageW - 76,
    height: 48,
    color: rgb(0.96, 0.98, 1),
    borderColor: border,
    borderWidth: 1,
  });

  page.drawText('NOMOR PESERTA', {
    x: 52,
    y: cursorY - 12,
    size: 8.5,
    font: fontBold,
    color: slate,
  });
  page.drawText(sanitizePdfText(input.registrationNo), {
    x: 52,
    y: cursorY - 30,
    size: 16,
    font: fontBold,
    color: navy,
  });

  const statusText =
    input.status === 'verified'
      ? 'TERVERIFIKASI'
      : input.status === 'rejected'
        ? 'DITOLAK / PERLU PERBAIKAN'
        : 'MENUNGGU VERIFIKASI';
  const statusColor =
    input.status === 'verified'
      ? rgb(0.06, 0.48, 0.28)
      : input.status === 'rejected'
        ? rgb(0.75, 0.14, 0.14)
        : rgb(0.72, 0.45, 0.05);
  const stW = fontBold.widthOfTextAtSize(statusText, 11);
  page.drawText('STATUS PENDAFTARAN', {
    x: pageW - 52 - Math.max(stW, 110),
    y: cursorY - 12,
    size: 8.5,
    font: fontBold,
    color: slate,
  });
  page.drawText(statusText, {
    x: pageW - 52 - stW,
    y: cursorY - 30,
    size: 11,
    font: fontBold,
    color: statusColor,
  });

  // Main Card: Photo + Detail Peserta
  cursorY -= 64;
  const photoBoxW = 104;
  const photoBoxH = 132;
  const photoX = 42;
  const photoY = cursorY - photoBoxH;

  page.drawRectangle({
    x: photoX,
    y: photoY,
    width: photoBoxW,
    height: photoBoxH,
    color: rgb(0.96, 0.97, 0.98),
    borderColor: border,
    borderWidth: 1,
  });

  const photoImg = await embedImageFromUrl(pdfDoc, input.photoUrl);
  if (photoImg) {
    const scale = Math.min(photoBoxW / photoImg.width, photoBoxH / photoImg.height);
    const drawW = photoImg.width * scale;
    const drawH = photoImg.height * scale;
    page.drawImage(photoImg, {
      x: photoX + (photoBoxW - drawW) / 2,
      y: photoY + (photoBoxH - drawH) / 2,
      width: drawW,
      height: drawH,
    });
  } else {
    const ph = 'PAS FOTO';
    const phW = fontBold.widthOfTextAtSize(ph, 9);
    page.drawText(ph, {
      x: photoX + (photoBoxW - phW) / 2,
      y: photoY + photoBoxH / 2 - 4,
      size: 9,
      font: fontBold,
      color: slate,
    });
  }

  const infoX = photoX + photoBoxW + 22;
  const valX = infoX + 126;
  const maxValW = pageW - valX - 42;
  let rowY = cursorY - 12;

  const payLabel =
    input.feeAmount <= 0
      ? 'Gratis'
      : `Rp ${input.feeAmount.toLocaleString('id-ID')} (${
          input.paymentStatus === 'verified'
            ? 'Lunas / Terverifikasi'
            : input.paymentStatus === 'rejected'
              ? 'Bukti Ditolak'
              : 'Menunggu Cek Bukti'
        })`;

  const rows: Array<[string, string]> = [
    ['NISN (ID Utama)', input.nisn],
    [input.participantType === 'tim' ? 'Nama Ketua Tim' : 'Nama Lengkap', input.fullName],
    ...(input.teamName ? [['Nama Tim', input.teamName] as [string, string]] : []),
    ['Cabang Lomba', `${input.branchName} (${input.branchLevel})`],
    ['Kategori', input.participantType === 'tim' ? 'Tim / Beregu' : 'Individu'],
    ['Asal Sekolah', input.schoolName || '-'],
    ['Kelas / Jenjang', input.gradeLevel || '-'],
    ['No. WhatsApp', input.phone || '-'],
    ['Biaya / Pembayaran', payLabel],
    ['Waktu Daftar', input.registeredAtText],
  ];

  for (const [label, value] of rows) {
    page.drawText(label, { x: infoX, y: rowY, size: 9.5, font: fontBold, color: slate });
    page.drawText(':', { x: valX - 10, y: rowY, size: 9.5, font: fontBold, color: slate });
    const lines = wrapTextToWidth(value, fontReg, 9.8, maxValW);
    for (let i = 0; i < Math.min(2, lines.length); i++) {
      page.drawText(lines[i], {
        x: valX,
        y: rowY - i * 13,
        size: 9.8,
        font: label === 'NISN (ID Utama)' || label === 'Cabang Lomba' ? fontBold : fontReg,
        color: dark,
      });
    }
    rowY -= Math.max(19, lines.length * 13 + 6);
  }

  // Team members section (jika tim/beregu)
  let nextY = Math.min(photoY - 22, rowY - 12);
  if (input.members.length > 0) {
    page.drawText('ANGGOTA TIM TERDAFTAR', {
      x: 42,
      y: nextY,
      size: 10,
      font: fontBold,
      color: navy,
    });
    nextY -= 16;

    page.drawRectangle({
      x: 42,
      y: nextY - 4,
      width: pageW - 84,
      height: 20,
      color: rgb(0.94, 0.96, 0.99),
      borderColor: border,
      borderWidth: 0.8,
    });
    page.drawText('No', { x: 50, y: nextY + 2, size: 9, font: fontBold, color: navy });
    page.drawText('NISN', { x: 80, y: nextY + 2, size: 9, font: fontBold, color: navy });
    page.drawText('Nama Lengkap Anggota', { x: 180, y: nextY + 2, size: 9, font: fontBold, color: navy });
    page.drawText('Kelas', { x: pageW - 115, y: nextY + 2, size: 9, font: fontBold, color: navy });
    nextY -= 20;

    input.members.forEach((m, idx) => {
      page.drawRectangle({
        x: 42,
        y: nextY - 4,
        width: pageW - 84,
        height: 20,
        borderColor: border,
        borderWidth: 0.6,
      });
      page.drawText(String(idx + 2), { x: 50, y: nextY + 2, size: 9, font: fontReg, color: dark });
      page.drawText(sanitizePdfText(m.nisn), { x: 80, y: nextY + 2, size: 9, font: fontBold, color: dark });
      page.drawText(sanitizePdfText(m.fullName).slice(0, 42), {
        x: 180,
        y: nextY + 2,
        size: 9,
        font: fontReg,
        color: dark,
      });
      page.drawText(sanitizePdfText(m.gradeLevel || '-').slice(0, 14), {
        x: pageW - 115,
        y: nextY + 2,
        size: 9,
        font: fontReg,
        color: dark,
      });
      nextY -= 20;
    });
    nextY -= 14;
  }

  // Footer Info + QR Code Cek Status
  const boxH = 112;
  const boxY = Math.max(54, Math.min(nextY - boxH, 165));
  page.drawRectangle({
    x: 42,
    y: boxY,
    width: pageW - 84,
    height: boxH,
    color: rgb(0.98, 0.99, 1),
    borderColor: border,
    borderWidth: 1,
  });

  const qrBuf = await QRCode.toBuffer(input.lookupUrl, {
    type: 'png',
    width: 220,
    margin: 1,
    color: { dark: '#0f172a', light: '#ffffff' },
  });
  const qrImg = await pdfDoc.embedPng(qrBuf);
  page.drawImage(qrImg, { x: 56, y: boxY + 14, width: 84, height: 84 });

  const noteX = 156;
  page.drawText('INFORMASI PELAKSANAAN & VERIFIKASI', {
    x: noteX,
    y: boxY + boxH - 22,
    size: 9.5,
    font: fontBold,
    color: navy,
  });
  const notes = [
    `Lokasi: ${input.venue || 'SMA Negeri 1 Gianyar'}`,
    ...(input.eventDateText ? [`Jadwal: ${input.eventDateText}`] : []),
    'Simpan dan bawa bukti pendaftaran ini saat registrasi ulang / pelaksanaan lomba.',
    'Pindai QR Code di samping atau masukkan NISN di halaman kegiatan untuk cek status & unduh E-Sertifikat.',
  ];
  let ny = boxY + boxH - 38;
  for (const line of notes) {
    const wrapped = wrapTextToWidth(line, fontReg, 8.6, pageW - noteX - 52);
    for (const w of wrapped) {
      page.drawText(w, { x: noteX, y: ny, size: 8.6, font: fontReg, color: slate });
      ny -= 12;
    }
  }

  page.drawText(
    sanitizePdfText(`Dicetak otomatis melalui Portal Kegiatan SMA Negeri 1 Gianyar • ${input.eventName}`),
    { x: 42, y: 26, size: 8, font: fontReg, color: slate }
  );

  return pdfDoc.save();
}
