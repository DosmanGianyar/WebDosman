import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import QRCode from 'qrcode';
import { PDFDocument, StandardFonts, rgb, type PDFFont } from 'pdf-lib';
import {
  DEFAULT_PIAGAM_META,
  type CertificateLayoutConfig,
  type CertificateThemeAccent,
} from '@/lib/competitionEvents';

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

async function embedWatermarkFromUrl(
  pdfDoc: PDFDocument,
  assetUrl?: string | null,
  opacity = 0.065
) {
  const filePath = resolveLocalPublicAsset(assetUrl);
  if (!filePath) return null;
  try {
    const raw = await fs.readFile(filePath);
    const { data, info } = await sharp(raw)
      .resize({ width: 420, height: 420, fit: 'inside' })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    for (let i = 3; i < data.length; i += 4) {
      data[i] = Math.round(data[i] * opacity);
    }
    const pngBuf = await sharp(data, {
      raw: { width: info.width, height: info.height, channels: info.channels },
    })
      .png()
      .toBuffer();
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
  eventYear?: number;
  eventLogoUrl?: string | null;
  templateTargetType?: 'all' | 'peserta' | 'juara' | string;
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
  verifyCode?: string;
}

const PIAGAM_THEMES: Record<
  CertificateThemeAccent,
  {
    primary: ReturnType<typeof rgb>;
    primarySoft: ReturnType<typeof rgb>;
    gold: ReturnType<typeof rgb>;
    goldDark: ReturnType<typeof rgb>;
    goldLight: ReturnType<typeof rgb>;
    parchment: ReturnType<typeof rgb>;
  }
> = {
  navy_gold: {
    primary: rgb(0.055, 0.145, 0.285), // Royal Navy
    primarySoft: rgb(0.11, 0.23, 0.41),
    gold: rgb(0.75, 0.56, 0.17), // Antique Gold
    goldDark: rgb(0.57, 0.4, 0.08),
    goldLight: rgb(0.91, 0.82, 0.56),
    parchment: rgb(0.998, 0.996, 0.992),
  },
  crimson_gold: {
    primary: rgb(0.43, 0.08, 0.14), // Balinese Crimson Maroon
    primarySoft: rgb(0.56, 0.13, 0.2),
    gold: rgb(0.76, 0.57, 0.18),
    goldDark: rgb(0.58, 0.4, 0.08),
    goldLight: rgb(0.92, 0.83, 0.58),
    parchment: rgb(0.998, 0.996, 0.992),
  },
  emerald_gold: {
    primary: rgb(0.05, 0.26, 0.2), // Deep Academic Emerald
    primarySoft: rgb(0.1, 0.36, 0.28),
    gold: rgb(0.75, 0.56, 0.17),
    goldDark: rgb(0.56, 0.39, 0.08),
    goldLight: rgb(0.9, 0.82, 0.57),
    parchment: rgb(0.996, 0.998, 0.996),
  },
};

function resolveOfficialLetterNumber(
  manualLetterNumber: string | undefined,
  fallbackCertNumber: string
): string {
  const manual = String(manualLetterNumber || '').trim();
  if (!manual) return fallbackCertNumber;
  if (manual.includes('{NO}')) {
    return manual.replace(/\{NO\}/g, fallbackCertNumber);
  }
  return manual;
}

/**
 * Menghasilkan PDF Piagam Penghargaan / E-Sertifikat resmi per kegiatan.
 * - Tanpa gambar background kustom: merender desain elegan Piagam Resmi 2027 dengan Kop Surat SIMAK
 *   SMA Negeri 1 Gianyar, ornamen bingkai vektor, data peserta dinamis, QR verifikasi, & blok TTE Kepala Sekolah.
 * - Dengan gambar background kustom: merender background + field terposisi + QR verifikasi.
 */
export async function generateCertificatePdf(input: CertificateRenderInput): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Piagam Penghargaan ${input.eventName} - ${input.values.NAMA}`);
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
    sans_italic: await pdfDoc.embedFont(StandardFonts.HelveticaOblique),
    serif: await pdfDoc.embedFont(StandardFonts.TimesRoman),
    serif_bold: await pdfDoc.embedFont(StandardFonts.TimesRomanBold),
    serif_italic: await pdfDoc.embedFont(StandardFonts.TimesRomanItalic),
    serif_bold_italic: await pdfDoc.embedFont(StandardFonts.TimesRomanBoldItalic),
  };

  const meta = { ...DEFAULT_PIAGAM_META, ...(input.layout.meta || {}) };
  const resolvedLetterNo = resolveOfficialLetterNumber(
    meta.letterNumber,
    input.values.NO_SERTIFIKAT
  );
  const bgImage = await embedImageFromUrl(pdfDoc, input.backgroundUrl);

  // =========================================================================
  // MODE A: DESAIN PIAGAM PENGHARGAAN RESMI BAWAAN (ELEGAN + KOP SIMAK + TTE)
  // =========================================================================
  if (!bgImage) {
    const isWinnerDesign =
      input.templateTargetType === 'juara' ||
      Boolean(
        input.values.PREDIKAT && input.values.PREDIKAT.trim().toLowerCase() !== 'peserta'
      );
    const theme = PIAGAM_THEMES[meta.themeAccent] || PIAGAM_THEMES.navy_gold;
    const ink = rgb(0.09, 0.12, 0.18);
    const slate = rgb(0.31, 0.37, 0.45);
    const white = rgb(1, 1, 1);
    const champagne = rgb(0.985, 0.96, 0.885);

    const drawCentered = (
      raw: string,
      y: number,
      fontSize: number,
      font: PDFFont,
      color: ReturnType<typeof rgb>,
      maxWidth = pageW * 0.78
    ) => {
      const text = sanitizePdfText(raw);
      if (!text) return 0;
      let sz = fontSize;
      let w = font.widthOfTextAtSize(text, sz);
      while (w > maxWidth && sz > 8) {
        sz -= 0.5;
        w = font.widthOfTextAtSize(text, sz);
      }
      page.drawText(text, { x: (pageW - w) / 2, y, size: sz, font, color });
      return w;
    };

    // 1. Latar kertas parchment gading hangat
    page.drawRectangle({ x: 0, y: 0, width: pageW, height: pageH, color: theme.parchment });

    // 2. Bingkai arsitektural formal: outer solid frame + gold accents + inner double hairline
    const outerPad = 14;
    const band = 11;
    // Garis luar penuh warna tema
    page.drawRectangle({
      x: outerPad,
      y: outerPad,
      width: pageW - outerPad * 2,
      height: pageH - outerPad * 2,
      borderColor: theme.primary,
      borderWidth: band,
    });
    // Garis emas halus di dalam pita luar
    page.drawRectangle({
      x: outerPad + band / 2 + 2,
      y: outerPad + band / 2 + 2,
      width: pageW - (outerPad + band / 2 + 2) * 2,
      height: pageH - (outerPad + band / 2 + 2) * 2,
      borderColor: theme.gold,
      borderWidth: 1.8,
    });
    // Garis bingkai dalam halus
    const innerPad = 34;
    page.drawRectangle({
      x: innerPad,
      y: innerPad,
      width: pageW - innerPad * 2,
      height: pageH - innerPad * 2,
      borderColor: theme.primarySoft,
      borderWidth: 0.7,
    });

    // Aksen sudut dekoratif elegan (pita diagonal emas & primer di kanan-atas & kiri-bawah + ornamen sudut)
    const drawCornerRibbonTopRight = () => {
      const s1 = 92;
      const s2 = 74;
      const s3 = 62;
      // Lapisan primer luar (segitiga sudut kanan atas)
      page.drawSvgPath(`M 0 0 L ${s1} 0 L ${s1} ${s1} Z`, {
        x: pageW - outerPad - s1,
        y: pageH - outerPad,
        color: theme.primary,
      });
      // Lapisan emas tengah
      page.drawSvgPath(`M 0 0 L ${s2} 0 L ${s2} ${s2} Z`, {
        x: pageW - outerPad - s2,
        y: pageH - outerPad,
        color: theme.gold,
      });
      // Lapisan primer dalam
      page.drawSvgPath(`M 0 0 L ${s3} 0 L ${s3} ${s3} Z`, {
        x: pageW - outerPad - s3,
        y: pageH - outerPad,
        color: theme.primarySoft,
      });
    };

    const drawCornerRibbonBottomLeft = () => {
      const s1 = 92;
      const s2 = 74;
      const s3 = 62;
      page.drawSvgPath(`M 0 0 L 0 ${s1} L ${s1} ${s1} Z`, {
        x: outerPad,
        y: outerPad + s1,
        color: theme.primary,
      });
      page.drawSvgPath(`M 0 0 L 0 ${s2} L ${s2} ${s2} Z`, {
        x: outerPad,
        y: outerPad + s2,
        color: theme.gold,
      });
      page.drawSvgPath(`M 0 0 L 0 ${s3} L ${s3} ${s3} Z`, {
        x: outerPad,
        y: outerPad + s3,
        color: theme.primarySoft,
      });
    };

    drawCornerRibbonTopRight();
    drawCornerRibbonBottomLeft();

    // Sentuhan khusus Piagam Juara: aksen sudut emas tambahan di kiri-atas & kanan-bawah + bingkai dalam berganda
    if (isWinnerDesign) {
      const m1 = 44;
      const m2 = 30;
      // Kiri atas
      page.drawSvgPath(`M 0 0 L ${m1} 0 L 0 ${m1} Z`, {
        x: outerPad,
        y: pageH - outerPad,
        color: theme.gold,
      });
      page.drawSvgPath(`M 0 0 L ${m2} 0 L 0 ${m2} Z`, {
        x: outerPad,
        y: pageH - outerPad,
        color: theme.primary,
      });
      // Kanan bawah
      page.drawSvgPath(`M ${m1} 0 L ${m1} ${m1} L 0 ${m1} Z`, {
        x: pageW - outerPad - m1,
        y: outerPad + m1,
        color: theme.gold,
      });
      page.drawSvgPath(`M ${m2} 0 L ${m2} ${m2} L 0 ${m2} Z`, {
        x: pageW - outerPad - m2,
        y: outerPad + m2,
        color: theme.primary,
      });
      // Garis emas tipis ketiga di dalam bingkai untuk kesan eksklusif juara
      page.drawRectangle({
        x: innerPad + 3.5,
        y: innerPad + 3.5,
        width: pageW - (innerPad + 3.5) * 2,
        height: pageH - (innerPad + 3.5) * 2,
        borderColor: theme.goldLight,
        borderWidth: 0.7,
      });
    }

    // Ornamen siku geometris emas di 4 sudut bingkai dalam
    const corners: Array<[number, number, number, number]> = [
      [innerPad + 6, pageH - innerPad - 6, 1, -1],
      [pageW - innerPad - 6, pageH - innerPad - 6, -1, -1],
      [innerPad + 6, innerPad + 6, 1, 1],
      [pageW - innerPad - 6, innerPad + 6, -1, 1],
    ];
    for (const [cx, cy, dx, dy] of corners) {
      page.drawLine({
        start: { x: cx, y: cy },
        end: { x: cx + dx * 22, y: cy },
        thickness: 1.5,
        color: theme.gold,
      });
      page.drawLine({
        start: { x: cx, y: cy },
        end: { x: cx, y: cy + dy * 22 },
        thickness: 1.5,
        color: theme.gold,
      });
      // Permata sudut kecil
      page.drawRectangle({
        x: cx - 2.5,
        y: cy - 2.5,
        width: 5,
        height: 5,
        color: theme.gold,
      });
    }

    // 3. Watermark halus di tengah (prioritas: Watermark kustom template -> Logo Kegiatan / MACDOS -> Logo Sekolah)
    if (meta.watermarkEnabled !== false) {
      const wmSrc = meta.watermarkUrl || input.eventLogoUrl || '/images/logo-dosman.webp';
      const wmOpacity = Math.min(0.35, Math.max(0.02, Number(meta.watermarkOpacity) || 0.08));
      const watermark = await embedWatermarkFromUrl(pdfDoc, wmSrc, wmOpacity);
      if (watermark) {
        const wmSize = isLandscape ? 235 : 210;
        const wmScale = Math.min(wmSize / watermark.width, wmSize / watermark.height);
        const wmW = watermark.width * wmScale;
        const wmH = watermark.height * wmScale;
        page.drawImage(watermark, {
          x: (pageW - wmW) / 2,
          y: pageH * 0.44 - wmH / 2,
          width: wmW,
          height: wmH,
        });
      }
    }

    // 4. Kop Surat Resmi SMA Negeri 1 Gianyar (dari SIMAK — ukuran besar & tegas)
    let cursorY = pageH - 42;
    if (meta.showSchoolKop) {
      const kopImg = await embedImageFromUrl(pdfDoc, '/images/kop-surat-sman1-gianyar.png');
      if (kopImg) {
        const maxKopW = isLandscape ? 585 : pageW - 92;
        const sc = maxKopW / kopImg.width;
        const kopW = kopImg.width * sc;
        const kopH = kopImg.height * sc;
        page.drawImage(kopImg, {
          x: (pageW - kopW) / 2,
          y: cursorY - kopH,
          width: kopW,
          height: kopH,
        });
        cursorY = cursorY - kopH - (isLandscape ? 26 : 34);
      } else {
        drawCentered('PEMERINTAH PROVINSI BALI', cursorY - 12, 10, fonts.serif_bold, slate);
        drawCentered('SMA NEGERI 1 GIANYAR', cursorY - 28, 15, fonts.serif_bold, theme.primary);
        cursorY -= 56;
      }
    } else {
      cursorY -= 26;
    }

    // 5. Judul Piagam Penghargaan + Garis Ornamen Emas
    const titleSize = isLandscape ? 25 : 23;
    const titleW = drawCentered(
      meta.titleText.toUpperCase(),
      cursorY,
      titleSize,
      fonts.serif_bold,
      theme.primary
    );
    const wingW = isLandscape ? 52 : 32;
    const titleMidY = cursorY + titleSize * 0.34;
    if (titleW > 0) {
      const leftStart = (pageW - titleW) / 2 - 14;
      const rightStart = (pageW + titleW) / 2 + 14;
      page.drawLine({
        start: { x: leftStart - wingW, y: titleMidY },
        end: { x: leftStart, y: titleMidY },
        thickness: 1.3,
        color: theme.gold,
      });
      page.drawLine({
        start: { x: rightStart, y: titleMidY },
        end: { x: rightStart + wingW, y: titleMidY },
        thickness: 1.3,
        color: theme.gold,
      });
    }

    // 6. Nomor Surat Resmi (Input manual admin atau otomatis)
    cursorY -= isLandscape ? 18 : 24;
    const displayNumber = resolvedLetterNo
      ? /^(no\.?|nomor)/i.test(resolvedLetterNo)
        ? resolvedLetterNo
        : `Nomor : ${resolvedLetterNo}`
      : '';
    if (displayNumber) {
      drawCentered(displayNumber, cursorY, 10.5, fonts.sans_bold, theme.primarySoft, pageW * 0.8);
    }

    // 7. Data Penerima (Dinamis dari pendaftar)
    cursorY -= isLandscape ? 22 : 32;
    drawCentered(
      isWinnerDesign
        ? 'Diberikan dengan bangga atas prestasi gemilang kepada :'
        : 'Diberikan dengan hormat kepada :',
      cursorY,
      11,
      fonts.serif_italic,
      slate
    );

    cursorY -= isLandscape ? 32 : 40;
    const nameW = drawCentered(
      input.values.NAMA,
      cursorY,
      isLandscape ? 29 : 26,
      fonts.serif_bold,
      theme.primary,
      pageW * 0.78
    );

    // Garis bawah emas (beri ruang untuk descender huruf y/g/p/j)
    const nameRuleW = Math.max(210, Math.min(pageW * 0.58, nameW + 52));
    page.drawLine({
      start: { x: (pageW - nameRuleW) / 2, y: cursorY - 9 },
      end: { x: (pageW + nameRuleW) / 2, y: cursorY - 9 },
      thickness: isWinnerDesign ? 1.4 : 1.1,
      color: theme.gold,
    });
    if (isWinnerDesign) {
      page.drawLine({
        start: { x: (pageW - nameRuleW * 0.72) / 2, y: cursorY - 12.5 },
        end: { x: (pageW + nameRuleW * 0.72) / 2, y: cursorY - 12.5 },
        thickness: 0.7,
        color: theme.goldLight,
      });
    }

    // Asal Sekolah (+ Nama Tim bila beregu)
    cursorY -= isLandscape ? 27 : 31;
    const schoolLine = [
      input.values.ASAL_SEKOLAH,
      input.values.NAMA_TIM ? `Tim: ${input.values.NAMA_TIM}` : '',
    ]
      .filter(Boolean)
      .join('  |  ');
    if (schoolLine) {
      drawCentered(schoolLine, cursorY, 12.5, fonts.sans_bold, ink, pageW * 0.78);
    }

    // 8. Predikat / Peran & Cabang Lomba
    cursorY -= isLandscape ? 22 : 30;
    drawCentered(
      isWinnerDesign ? 'Atas Prestasinya Sebagai :' : 'Sebagai :',
      cursorY,
      10.5,
      fonts.serif_italic,
      slate
    );

    const predikatText = sanitizePdfText(input.values.PREDIKAT || 'Peserta');
    if (isWinnerDesign) {
      // Pita / Banner Prestasi Emas khusus Piagam Juara dengan ruang napas lega
      const pSize = isLandscape ? 20 : 19;
      const pFont = fonts.serif_bold_italic;
      const pTextW = pFont.widthOfTextAtSize(predikatText, pSize);
      const pillW = Math.max(186, Math.min(pageW * 0.58, pTextW + 64));
      const pillH = 32;
      const pillX = (pageW - pillW) / 2;
      const pillTop = cursorY - (isLandscape ? 10 : 14);
      const pillY = pillTop - pillH;

      page.drawRectangle({
        x: pillX,
        y: pillY,
        width: pillW,
        height: pillH,
        color: champagne,
        borderColor: theme.gold,
        borderWidth: 1.3,
      });
      page.drawRectangle({
        x: pillX + 3,
        y: pillY + 3,
        width: pillW - 6,
        height: pillH - 6,
        borderColor: theme.goldLight,
        borderWidth: 0.6,
      });
      page.drawSvgPath('M 0 -3.5 L 4 0 L 0 3.5 L -4 0 Z', {
        x: pillX + 14,
        y: pillY + pillH / 2,
        color: theme.gold,
      });
      page.drawSvgPath('M 0 -3.5 L 4 0 L 0 3.5 L -4 0 Z', {
        x: pillX + pillW - 14,
        y: pillY + pillH / 2,
        color: theme.gold,
      });
      drawCentered(predikatText, pillY + 9.5, pSize, pFont, theme.primary, pillW - 40);
      cursorY = pillY - (isLandscape ? 13 : 18);
    } else {
      cursorY -= isLandscape ? 26 : 32;
      drawCentered(
        predikatText,
        cursorY,
        isLandscape ? 21 : 20,
        fonts.serif_bold_italic,
        theme.goldDark,
        pageW * 0.75
      );
      cursorY -= isLandscape ? 14 : 18;
    }

    // Garis pembatas ornamen dengan permata emas di tengah
    const divW = isLandscape ? 320 : 250;
    page.drawLine({
      start: { x: (pageW - divW) / 2, y: cursorY },
      end: { x: pageW / 2 - 11, y: cursorY },
      thickness: 0.85,
      color: theme.gold,
    });
    page.drawLine({
      start: { x: pageW / 2 + 11, y: cursorY },
      end: { x: (pageW + divW) / 2, y: cursorY },
      thickness: 0.85,
      color: theme.gold,
    });
    page.drawSvgPath('M 0 -4.5 L 5.5 0 L 0 4.5 L -5.5 0 Z', {
      x: pageW / 2,
      y: cursorY,
      color: theme.gold,
    });

    // Nama Cabang Lomba & Judul Kegiatan
    cursorY -= isLandscape ? 20 : 26;
    if (input.values.CABANG_LOMBA) {
      drawCentered(
        input.values.CABANG_LOMBA.toUpperCase(),
        cursorY,
        isLandscape ? 13.5 : 13,
        fonts.sans_bold,
        theme.primary,
        pageW * 0.78
      );
      cursorY -= isLandscape ? 17 : 21;
    }

    const eventBannerTitle = (
      meta.eventDisplayTitle ||
      `${input.eventName}${input.eventYear ? ` ${input.eventYear}` : ''}`
    ).toUpperCase();
    drawCentered(
      eventBannerTitle,
      cursorY,
      isLandscape ? 12 : 11.5,
      fonts.sans_bold,
      theme.goldDark,
      pageW * 0.8
    );

    // 9. BAGIAN BAWAH: KIRI (QR VERIFIKASI & INFO TTE) + KANAN (TANGGAL & BLOK TTE KEPALA SEKOLAH)
    const bottomY = isLandscape ? 46 : 62;

    // 9a. Kiri Bawah — QR Code Verifikasi & Keterangan Keaslian Elektronik (bebas dari pita sudut kiri bawah)
    if (input.layout.qr.enabled && input.verifyUrl) {
      const qrSize = isLandscape ? 58 : 52;
      const qrBoxX = isLandscape ? 92 : 64;
      const qrBoxY = bottomY;

      const qrBuf = await QRCode.toBuffer(input.verifyUrl, {
        type: 'png',
        width: 240,
        margin: 1,
        color: { dark: '#0f294a', light: '#ffffff' },
      });
      const qrImg = await pdfDoc.embedPng(qrBuf);

      page.drawRectangle({
        x: qrBoxX - 4,
        y: qrBoxY - 4,
        width: qrSize + 8,
        height: qrSize + 8,
        color: white,
        borderColor: theme.gold,
        borderWidth: 0.9,
      });
      page.drawImage(qrImg, { x: qrBoxX, y: qrBoxY, width: qrSize, height: qrSize });

      const infoX = qrBoxX + qrSize + 14;
      const infoMaxW = isLandscape ? 265 : 195;
      page.drawText('VERIFIKASI KEASLIAN DOKUMEN', {
        x: infoX,
        y: qrBoxY + qrSize - 8,
        size: 7.4,
        font: fonts.sans_bold,
        color: theme.primary,
      });
      const verifyDesc = meta.electronicSignEnabled
        ? 'Dokumen ini telah ditandatangani secara elektronik (TTE) melalui Portal Resmi SMA Negeri 1 Gianyar. Pindai QR Code untuk memeriksa keaslian piagam.'
        : 'Dokumen ini diterbitkan resmi melalui Portal Kegiatan SMA Negeri 1 Gianyar. Pindai QR Code untuk memeriksa keaslian piagam.';
      const descLines = wrapTextToWidth(verifyDesc, fonts.sans, 6.8, infoMaxW);
      descLines.slice(0, 4).forEach((ln, idx) => {
        page.drawText(ln, {
          x: infoX,
          y: qrBoxY + qrSize - 19 - idx * 9.5,
          size: 6.8,
          font: fonts.sans,
          color: slate,
        });
      });

      const metaFoot = [
        input.verifyCode ? `Kode: ${input.verifyCode}` : '',
        input.values.NISN ? `NISN: ${input.values.NISN}` : '',
      ]
        .filter(Boolean)
        .join('  |  ');
      if (metaFoot) {
        page.drawText(sanitizePdfText(metaFoot), {
          x: infoX,
          y: qrBoxY + 1,
          size: 6.8,
          font: fonts.sans_bold,
          color: theme.primarySoft,
        });
      }
    }

    // 9a-extra. Medali Segel Kehormatan Emas-Zamrud di tengah-bawah (khusus Piagam Juara Landscape)
    if (isWinnerDesign && isLandscape) {
      const sealCx = 468;
      const sealCy = bottomY + 42;
      // Dua pita ekor medali di bawah lingkaran segel
      page.drawSvgPath('M -12 0 L -2 0 L -6 28 L -13 22 L -19 28 Z', {
        x: sealCx,
        y: sealCy - 18,
        color: theme.primary,
      });
      page.drawSvgPath('M 2 0 L 12 0 L 19 28 L 13 22 L 6 28 Z', {
        x: sealCx,
        y: sealCy - 18,
        color: theme.goldDark,
      });
      // Cincin luar emas & inti zamrud
      page.drawCircle({
        x: sealCx,
        y: sealCy,
        size: 25,
        color: theme.gold,
        borderColor: theme.goldDark,
        borderWidth: 1,
      });
      page.drawCircle({
        x: sealCx,
        y: sealCy,
        size: 21,
        color: theme.primary,
        borderColor: theme.goldLight,
        borderWidth: 1,
      });
      // Bintang 5 sudut emas di pusat medali
      page.drawSvgPath(
        'M 0 -10 L 2.9 -3.2 L 10 -2.6 L 4.6 2.1 L 6.2 9.2 L 0 5.4 L -6.2 9.2 L -4.6 2.1 L -10 -2.6 L -2.9 -3.2 Z',
        {
          x: sealCx,
          y: sealCy + 2,
          color: theme.goldLight,
        }
      );
      const sealTxt = 'PRESTASI';
      const sw = fonts.sans_bold.widthOfTextAtSize(sealTxt, 5.4);
      page.drawText(sealTxt, {
        x: sealCx - sw / 2,
        y: sealCy - 13.5,
        size: 5.4,
        font: fonts.sans_bold,
        color: theme.goldLight,
      });
    }

    // 9b. Kanan Bawah — Tempat/Tanggal & Blok TTE Kepala Sekolah
    const tteBoxW = isLandscape ? 258 : 235;
    const tteBoxH = 60;
    const tteBoxX = pageW - (isLandscape ? 58 : 48) - tteBoxW;
    const tteBoxY = bottomY;

    const placeStr = sanitizePdfText(meta.issuedPlace || 'Gianyar');
    const cleanDate = sanitizePdfText(input.values.TANGGAL || '').replace(
      new RegExp(`^${placeStr}\\s*,\\s*`, 'i'),
      ''
    );

    const metaYStart = tteBoxY + tteBoxH + 30;
    page.drawText(`Dikeluarkan di : ${placeStr}`, {
      x: tteBoxX + 4,
      y: metaYStart,
      size: 8.2,
      font: fonts.sans,
      color: ink,
    });
    page.drawText(`Pada Tanggal  : ${cleanDate || '-'}`, {
      x: tteBoxX + 4,
      y: metaYStart - 11,
      size: 8.2,
      font: fonts.sans,
      color: ink,
    });
    page.drawText('Mengetahui,', {
      x: tteBoxX + 4,
      y: metaYStart - 22,
      size: 8.2,
      font: fonts.sans,
      color: ink,
    });

    const signerTitle = sanitizePdfText(meta.signerTitle || 'KEPALA SEKOLAH');
    const signerName = sanitizePdfText(meta.signerName || '(Nama Kepala Sekolah)');
    const signerNip = sanitizePdfText(meta.signerNip || '-');

    if (meta.electronicSignEnabled) {
      // Bingkai kotak TTE resmi
      page.drawRectangle({
        x: tteBoxX,
        y: tteBoxY,
        width: tteBoxW,
        height: tteBoxH,
        color: white,
        borderColor: theme.primary,
        borderWidth: 1,
      });
      page.drawRectangle({
        x: tteBoxX,
        y: tteBoxY,
        width: 3.5,
        height: tteBoxH,
        color: theme.gold,
      });

      // Logo Pemprov Bali di sisi kiri kotak TTE
      const pemprovLogo =
        (await embedImageFromUrl(pdfDoc, '/images/logo-pemprov-bali.png')) ||
        (await embedImageFromUrl(pdfDoc, '/images/logo-dosman.webp'));
      const logoAreaW = 46;
      if (pemprovLogo) {
        const lsc = Math.min(42 / pemprovLogo.width, 46 / pemprovLogo.height);
        const lw = pemprovLogo.width * lsc;
        const lh = pemprovLogo.height * lsc;
        page.drawImage(pemprovLogo, {
          x: tteBoxX + 9 + (logoAreaW - lw) / 2,
          y: tteBoxY + (tteBoxH - lh) / 2,
          width: lw,
          height: lh,
        });
      }

      const tx = tteBoxX + 60;
      const maxSigTextW = tteBoxW - 68;
      const tteHeader = 'Ditandatangani secara elektronik oleh :';
      page.drawText(tteHeader, {
        x: tx,
        y: tteBoxY + tteBoxH - 13,
        size: 7.3,
        font: fonts.sans,
        color: slate,
      });
      const tteHeadW = fonts.sans.widthOfTextAtSize(tteHeader, 7.3);
      page.drawLine({
        start: { x: tx, y: tteBoxY + tteBoxH - 15 },
        end: { x: tx + Math.min(maxSigTextW, tteHeadW), y: tteBoxY + tteBoxH - 15 },
        thickness: 0.5,
        color: slate,
      });

      page.drawText(signerTitle.toUpperCase(), {
        x: tx,
        y: tteBoxY + tteBoxH - 25,
        size: 8.1,
        font: fonts.sans_bold,
        color: theme.primary,
      });

      let sNameSize = 9.8;
      while (fonts.sans_bold.widthOfTextAtSize(signerName, sNameSize) > maxSigTextW && sNameSize > 7.5) {
        sNameSize -= 0.4;
      }
      page.drawText(signerName, {
        x: tx,
        y: tteBoxY + 20,
        size: sNameSize,
        font: fonts.sans_bold,
        color: ink,
      });

      const nipText = /^nip/i.test(signerNip) ? signerNip : `NIP. ${signerNip}`;
      page.drawText(nipText, {
        x: tx,
        y: tteBoxY + 8,
        size: 8,
        font: fonts.sans,
        color: slate,
      });
    } else {
      // Mode tanda tangan basah/manual
      page.drawText(signerTitle, {
        x: tteBoxX + 4,
        y: tteBoxY + tteBoxH - 8,
        size: 8.5,
        font: fonts.sans_bold,
        color: theme.primary,
      });
      page.drawText(signerName, {
        x: tteBoxX + 4,
        y: tteBoxY + 14,
        size: 9.5,
        font: fonts.sans_bold,
        color: ink,
      });
      const nameUnderW = Math.min(tteBoxW - 12, fonts.sans_bold.widthOfTextAtSize(signerName, 9.5));
      page.drawLine({
        start: { x: tteBoxX + 4, y: tteBoxY + 12 },
        end: { x: tteBoxX + 4 + nameUnderW, y: tteBoxY + 12 },
        thickness: 0.7,
        color: ink,
      });
      const nipText = /^nip/i.test(signerNip) ? signerNip : `NIP. ${signerNip}`;
      page.drawText(nipText, {
        x: tteBoxX + 4,
        y: tteBoxY + 2,
        size: 8.2,
        font: fonts.sans,
        color: slate,
      });
    }

    return pdfDoc.save();
  }

  // =========================================================================
  // MODE B: BACKGROUND KUSTOM (UPLOAD GAMBAR SENDIRI + KOORDINAT FIELD)
  // =========================================================================
  page.drawImage(bgImage, { x: 0, y: 0, width: pageW, height: pageH });

  const resolvedValues = {
    ...input.values,
    NO_SERTIFIKAT: resolvedLetterNo,
  };

  for (const field of input.layout.fields) {
    if (!field.enabled) continue;
    const rawValue = String(resolvedValues[field.key] || '').trim();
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
  moodleUsername?: string;
  moodlePassword?: string;
  moodleCohort?: string;
}

/**
 * Menghasilkan PDF Bukti Pendaftaran / Kartu Peserta resmi bergaya formal instansi sekolah
 * (Kop Surat SMA Negeri 1 Gianyar, tabel biodata terstruktur, pas foto 3x4 berbingkai,
 * ketentuan pelaksanaan, QR Code verifikasi, dan kolom pengesahan panitia).
 */
export async function generateRegistrationProofPdf(
  input: RegistrationProofInput
): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`Kartu Peserta ${input.eventName} - ${input.registrationNo}`);
  pdfDoc.setAuthor('SMA Negeri 1 Gianyar (DOSMAN)');

  const pageW = 210 * MM_TO_PT; // 595.28 pt
  const pageH = 297 * MM_TO_PT; // 841.89 pt
  const page = pdfDoc.addPage([pageW, pageH]);

  const fontSans = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSansBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontSansItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const fontSerif = await pdfDoc.embedFont(StandardFonts.TimesRoman);
  const fontSerifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const fontMonoBold = await pdfDoc.embedFont(StandardFonts.CourierBold);

  // Palet formal instansi (Royal Navy, Emas Klasik, Slate Gelap)
  const navy = rgb(0.06, 0.16, 0.32);
  const navySoft = rgb(0.11, 0.24, 0.44);
  const gold = rgb(0.75, 0.56, 0.16);
  const goldDark = rgb(0.56, 0.39, 0.08);
  const ink = rgb(0.09, 0.12, 0.18);
  const slate = rgb(0.32, 0.38, 0.46);
  const muted = rgb(0.47, 0.53, 0.61);
  const borderColor = rgb(0.78, 0.82, 0.88);
  const tintBg = rgb(0.965, 0.975, 0.99);
  const zebraBg = rgb(0.98, 0.985, 0.995);
  const white = rgb(1, 1, 1);

  const marginX = 38;
  const contentW = pageW - marginX * 2;

  const drawCenteredText = (
    text: string,
    y: number,
    size: number,
    font: PDFFont,
    color: ReturnType<typeof rgb>,
    centerX = pageW / 2
  ) => {
    const clean = sanitizePdfText(text);
    const w = font.widthOfTextAtSize(clean, size);
    page.drawText(clean, { x: centerX - w / 2, y, size, font, color });
  };

  // 1. Bingkai Ganda Formal Dokumen (Luar Navy + Dalam Emas Halus)
  page.drawRectangle({
    x: 22,
    y: 22,
    width: pageW - 44,
    height: pageH - 44,
    borderColor: navy,
    borderWidth: 1.4,
    color: white,
  });
  page.drawRectangle({
    x: 26,
    y: 26,
    width: pageW - 52,
    height: pageH - 52,
    borderColor: gold,
    borderWidth: 0.6,
  });

  // 2. KOP SURAT RESMI SMA NEGERI 1 GIANYAR
  const kopTopY = pageH - 42;
  const schoolLogo = await embedImageFromUrl(pdfDoc, '/images/logo-dosman.webp');
  const customEventLogo =
    input.eventLogoUrl && !input.eventLogoUrl.includes('logo-dosman')
      ? await embedImageFromUrl(pdfDoc, input.eventLogoUrl)
      : null;

  const drawFittedImage = (
    img: NonNullable<Awaited<ReturnType<typeof embedImageFromUrl>>>,
    boxX: number,
    boxY: number,
    boxW: number,
    boxH: number
  ) => {
    const sc = Math.min(boxW / img.width, boxH / img.height);
    const dw = img.width * sc;
    const dh = img.height * sc;
    page.drawImage(img, {
      x: boxX + (boxW - dw) / 2,
      y: boxY + (boxH - dh) / 2,
      width: dw,
      height: dh,
    });
  };

  if (schoolLogo) {
    drawFittedImage(schoolLogo, marginX + 2, kopTopY - 68, 60, 64);
  }
  if (customEventLogo) {
    drawFittedImage(customEventLogo, pageW - marginX - 62, kopTopY - 68, 60, 64);
  }

  const kopCenterX = customEventLogo ? pageW / 2 : pageW / 2 + 20;
  drawCenteredText('PEMERINTAH PROVINSI BALI', kopTopY - 11, 9.5, fontSerifBold, slate, kopCenterX);
  drawCenteredText(
    'DINAS PENDIDIKAN KEPEMUDAAN DAN OLAHRAGA',
    kopTopY - 23,
    10,
    fontSerifBold,
    navy,
    kopCenterX
  );
  drawCenteredText('SMA NEGERI 1 GIANYAR', kopTopY - 40, 15.5, fontSerifBold, navy, kopCenterX);
  drawCenteredText(
    `PANITIA PELAKSANA ${input.eventName.toUpperCase()} TAHUN ${input.eventYear}`,
    kopTopY - 53,
    9,
    fontSansBold,
    goldDark,
    kopCenterX
  );
  drawCenteredText(
    'Jl. Ratna Tegal Tugu, Gianyar, Bali  |  Telp. (0361) 943034  |  sman1-gianyar.sch.id',
    kopTopY - 65,
    7.8,
    fontSans,
    muted,
    kopCenterX
  );

  // Garis Kop Ganda (Tebal Navy + Tipis Emas)
  const kopLineY = kopTopY - 76;
  page.drawLine({
    start: { x: marginX, y: kopLineY },
    end: { x: pageW - marginX, y: kopLineY },
    thickness: 2.2,
    color: navy,
  });
  page.drawLine({
    start: { x: marginX, y: kopLineY - 3.5 },
    end: { x: pageW - marginX, y: kopLineY - 3.5 },
    thickness: 0.8,
    color: gold,
  });

  // 3. JUDUL DOKUMEN FORMAL
  let cursorY = kopLineY - 22;
  drawCenteredText('KARTU TANDA PESERTA & BUKTI PENDAFTARAN', cursorY, 13, fontSerifBold, navy);
  const titleRuleW = 248;
  page.drawLine({
    start: { x: (pageW - titleRuleW) / 2, y: cursorY - 4 },
    end: { x: (pageW + titleRuleW) / 2, y: cursorY - 4 },
    thickness: 1,
    color: gold,
  });

  cursorY -= 15;
  const subTitle = input.eventTagline
    ? `${input.eventName} (${input.eventYear}) - ${input.eventTagline}`
    : `${input.eventName} | Tahun ${input.eventYear}`;
  drawCenteredText(subTitle.slice(0, 86), cursorY, 8.8, fontSansItalic, slate);

  // 4. STRIP NOMOR PESERTA & STATUS VERIFIKASI
  cursorY -= 11;
  const stripH = 42;
  const stripY = cursorY - stripH;

  page.drawRectangle({
    x: marginX,
    y: stripY,
    width: contentW,
    height: stripH,
    color: tintBg,
    borderColor: borderColor,
    borderWidth: 0.9,
  });
  // Bar aksen kiri navy
  page.drawRectangle({
    x: marginX,
    y: stripY,
    width: 4.5,
    height: stripH,
    color: navy,
  });

  // Kiri: Nomor Peserta
  page.drawText('NOMOR PESERTA', {
    x: marginX + 16,
    y: stripY + stripH - 14,
    size: 7.5,
    font: fontSansBold,
    color: muted,
  });
  page.drawText(sanitizePdfText(input.registrationNo), {
    x: marginX + 16,
    y: stripY + 11,
    size: 15,
    font: fontSansBold,
    color: navy,
  });

  // Garis pemisah vertikal tengah-kanan
  const dividerX = marginX + contentW - 210;
  page.drawLine({
    start: { x: dividerX, y: stripY + 8 },
    end: { x: dividerX, y: stripY + stripH - 8 },
    thickness: 0.7,
    color: borderColor,
  });

  // Kanan: Status Pendaftaran & Status Pembayaran
  const statusText =
    input.status === 'verified'
      ? 'TERVERIFIKASI'
      : input.status === 'rejected'
        ? 'DITOLAK'
        : 'MENUNGGU VERIFIKASI';
  const statusFg =
    input.status === 'verified'
      ? rgb(0.05, 0.44, 0.25)
      : input.status === 'rejected'
        ? rgb(0.72, 0.12, 0.14)
        : rgb(0.68, 0.41, 0.04);
  const statusBg =
    input.status === 'verified'
      ? rgb(0.89, 0.97, 0.92)
      : input.status === 'rejected'
        ? rgb(0.99, 0.91, 0.91)
        : rgb(0.99, 0.95, 0.85);

  page.drawText('STATUS PENDAFTARAN', {
    x: dividerX + 14,
    y: stripY + stripH - 14,
    size: 7.2,
    font: fontSansBold,
    color: muted,
  });
  const stBadgeW = Math.min(182, fontSansBold.widthOfTextAtSize(statusText, 9) + 18);
  page.drawRectangle({
    x: dividerX + 14,
    y: stripY + 10,
    width: stBadgeW,
    height: 17,
    color: statusBg,
    borderColor: statusFg,
    borderWidth: 0.6,
  });
  page.drawText(statusText, {
    x: dividerX + 23,
    y: stripY + 15,
    size: 9,
    font: fontSansBold,
    color: statusFg,
  });

  // 5. SEKSI I: IDENTITAS PESERTA (Pas Foto 3x4 Berbingkai + Tabel Biodata Terstruktur)
  cursorY = stripY - 16;
  const drawSectionBar = (title: string, topY: number) => {
    const barH = 20;
    page.drawRectangle({
      x: marginX,
      y: topY - barH,
      width: contentW,
      height: barH,
      color: navy,
    });
    page.drawRectangle({
      x: marginX,
      y: topY - barH,
      width: 4,
      height: barH,
      color: gold,
    });
    page.drawText(sanitizePdfText(title), {
      x: marginX + 12,
      y: topY - 13.5,
      size: 9,
      font: fontSansBold,
      color: white,
    });
    return topY - barH;
  };

  cursorY = drawSectionBar('I. IDENTITAS PESERTA', cursorY) - 10;

  // Pas Foto 3x4 Berbingkai Formal
  const photoW = 96;
  const photoH = 128; // rasio tepat 3:4
  const photoX = marginX + 2;
  const photoY = cursorY - photoH;

  // Bingkai luar + mat putih
  page.drawRectangle({
    x: photoX - 3,
    y: photoY - 3,
    width: photoW + 6,
    height: photoH + 6,
    color: white,
    borderColor: navySoft,
    borderWidth: 1,
  });
  page.drawRectangle({
    x: photoX,
    y: photoY,
    width: photoW,
    height: photoH,
    color: tintBg,
    borderColor: borderColor,
    borderWidth: 0.5,
  });

  const photoImg = await embedImageFromUrl(pdfDoc, input.photoUrl);
  if (photoImg) {
    drawFittedImage(photoImg, photoX, photoY, photoW, photoH);
  } else {
    drawCenteredText('PAS FOTO', photoY + photoH / 2 + 4, 8.5, fontSansBold, muted, photoX + photoW / 2);
    drawCenteredText('3 x 4 cm', photoY + photoH / 2 - 9, 8, fontSans, muted, photoX + photoW / 2);
  }

  // Keterangan kecil di bawah foto
  drawCenteredText('Pas Foto Peserta (3x4)', photoY - 14, 7.3, fontSansItalic, muted, photoX + photoW / 2);

  // Tabel Biodata Terstruktur di kanan Pas Foto
  const tableX = photoX + photoW + 18;
  const tableW = marginX + contentW - tableX;
  const labelColW = 118;
  const valColX = tableX + labelColW + 12;
  const maxValW = tableW - labelColW - 20;

  const payLabel =
    input.feeAmount <= 0
      ? 'Gratis (Bebas Biaya)'
      : `Rp ${input.feeAmount.toLocaleString('id-ID')} (${
          input.paymentStatus === 'verified'
            ? 'LUNAS / TERVERIFIKASI'
            : input.paymentStatus === 'rejected'
              ? 'Bukti Ditolak'
              : input.paymentStatus === 'unpaid'
                ? 'Belum Dibayar'
                : 'Menunggu Verifikasi Bukti'
        })`;

  const biodataRows: Array<{ label: string; value: string; bold?: boolean }> = [
    { label: 'NISN (ID Utama)', value: input.nisn, bold: true },
    {
      label: input.participantType === 'tim' ? 'Nama Ketua Tim' : 'Nama Lengkap',
      value: input.fullName,
      bold: true,
    },
    ...(input.teamName ? [{ label: 'Nama Tim / Regu', value: input.teamName, bold: true }] : []),
    {
      label: 'Cabang Lomba',
      value: `${input.branchName} (${input.branchLevel})`,
      bold: true,
    },
    {
      label: 'Kategori Peserta',
      value: input.participantType === 'tim' ? 'Tim / Beregu' : 'Individu',
    },
    { label: 'Asal Sekolah', value: input.schoolName || '-' },
    { label: 'Kelas / Tingkat', value: input.gradeLevel || '-' },
    { label: 'No. WhatsApp', value: input.phone || '-' },
    { label: 'Biaya Pendaftaran', value: payLabel, bold: input.paymentStatus === 'verified' },
    { label: 'Waktu Pendaftaran', value: input.registeredAtText },
  ];

  const tableTopY = cursorY + 3;
  let rowTopY = tableTopY;

  biodataRows.forEach((row, idx) => {
    const valFont = row.bold ? fontSansBold : fontSans;
    const lines = wrapTextToWidth(row.value, valFont, 9, maxValW);
    const lineCount = Math.max(1, Math.min(2, lines.length));
    const rowH = lineCount === 1 ? 18 : 27;
    const rowBottomY = rowTopY - rowH;

    page.drawRectangle({
      x: tableX,
      y: rowBottomY,
      width: tableW,
      height: rowH,
      color: idx % 2 === 0 ? white : zebraBg,
      borderColor: borderColor,
      borderWidth: 0.5,
    });

    const textBaseY = rowTopY - 12.2;
    page.drawText(sanitizePdfText(row.label), {
      x: tableX + 8,
      y: textBaseY,
      size: 8.6,
      font: fontSansBold,
      color: slate,
    });
    page.drawText(':', {
      x: tableX + labelColW + 2,
      y: textBaseY,
      size: 8.6,
      font: fontSansBold,
      color: slate,
    });

    for (let i = 0; i < lineCount; i++) {
      page.drawText(lines[i], {
        x: valColX,
        y: textBaseY - i * 10.8,
        size: 9,
        font: valFont,
        color: row.label === 'Biaya Pendaftaran' && input.paymentStatus === 'verified'
          ? rgb(0.05, 0.44, 0.25)
          : ink,
      });
    }

    rowTopY = rowBottomY;
  });

  // Garis bingkai luar tabel biodata
  page.drawRectangle({
    x: tableX,
    y: rowTopY,
    width: tableW,
    height: tableTopY - rowTopY,
    borderColor: navySoft,
    borderWidth: 0.8,
  });

  let nextY = Math.min(photoY - 22, rowTopY - 12);
  let sectionNum = 2;

  // 6. SEKSI II (OPSIONAL): DAFTAR ANGGOTA TIM
  if (input.members.length > 0) {
    nextY = drawSectionBar('II. DAFTAR ANGGOTA TIM', nextY) - 6;
    sectionNum = 3;

    const headH = 18;
    page.drawRectangle({
      x: marginX,
      y: nextY - headH,
      width: contentW,
      height: headH,
      color: tintBg,
      borderColor: navySoft,
      borderWidth: 0.7,
    });
    page.drawText('No', { x: marginX + 10, y: nextY - 12.5, size: 8.3, font: fontSansBold, color: navy });
    page.drawText('NISN', { x: marginX + 38, y: nextY - 12.5, size: 8.3, font: fontSansBold, color: navy });
    page.drawText('Nama Lengkap Anggota', {
      x: marginX + 132,
      y: nextY - 12.5,
      size: 8.3,
      font: fontSansBold,
      color: navy,
    });
    page.drawText('Kelas', {
      x: marginX + contentW - 118,
      y: nextY - 12.5,
      size: 8.3,
      font: fontSansBold,
      color: navy,
    });
    page.drawText('Peran', {
      x: marginX + contentW - 64,
      y: nextY - 12.5,
      size: 8.3,
      font: fontSansBold,
      color: navy,
    });
    nextY -= headH;

    const allTeamRows = [
      { nisn: input.nisn, fullName: input.fullName, gradeLevel: input.gradeLevel || '-', role: 'Ketua' },
      ...input.members.map((m) => ({
        nisn: m.nisn,
        fullName: m.fullName,
        gradeLevel: m.gradeLevel || '-',
        role: 'Anggota',
      })),
    ];

    allTeamRows.forEach((m, idx) => {
      const rH = 16.5;
      page.drawRectangle({
        x: marginX,
        y: nextY - rH,
        width: contentW,
        height: rH,
        color: idx % 2 === 0 ? white : zebraBg,
        borderColor: borderColor,
        borderWidth: 0.5,
      });
      page.drawText(String(idx + 1), {
        x: marginX + 12,
        y: nextY - 11.5,
        size: 8.3,
        font: fontSans,
        color: ink,
      });
      page.drawText(sanitizePdfText(m.nisn), {
        x: marginX + 38,
        y: nextY - 11.5,
        size: 8.3,
        font: fontSansBold,
        color: ink,
      });
      page.drawText(sanitizePdfText(m.fullName).slice(0, 42), {
        x: marginX + 132,
        y: nextY - 11.5,
        size: 8.3,
        font: idx === 0 ? fontSansBold : fontSans,
        color: ink,
      });
      page.drawText(sanitizePdfText(m.gradeLevel).slice(0, 10), {
        x: marginX + contentW - 118,
        y: nextY - 11.5,
        size: 8.3,
        font: fontSans,
        color: slate,
      });
      page.drawText(m.role, {
        x: marginX + contentW - 64,
        y: nextY - 11.5,
        size: 8,
        font: fontSansBold,
        color: idx === 0 ? navy : slate,
      });
      nextY -= rH;
    });

    nextY -= 11;
  }

  // 6b. SEKSI AKSES UJIAN CBT / MOODLE (OTOMATIS TAMPIL HANYA JIKA TERVERIFIKASI)
  const hasMoodleCreds =
    input.status === 'verified' &&
    Boolean(input.moodleUsername?.trim()) &&
    Boolean(input.moodlePassword?.trim());

  const toRoman = (n: number) => (n === 2 ? 'II' : n === 3 ? 'III' : 'IV');

  if (hasMoodleCreds) {
    const moodleSecTitle = `${toRoman(sectionNum)}. AKSES UJIAN CBT / MOODLE (EXAM DOSMAN)`;
    sectionNum++;
    nextY = drawSectionBar(moodleSecTitle, nextY) - 6;

    const credH = 74;
    const credY = nextY - credH;
    page.drawRectangle({
      x: marginX,
      y: credY,
      width: contentW,
      height: credH,
      color: rgb(0.95, 0.975, 1),
      borderColor: navySoft,
      borderWidth: 0.9,
    });
    // Bar aksen kiri biru tegas
    page.drawRectangle({
      x: marginX,
      y: credY,
      width: 4.5,
      height: credH,
      color: rgb(0.02, 0.45, 0.78),
    });

    const mUser = sanitizePdfText(input.moodleUsername || '');
    const mPass = sanitizePdfText(input.moodlePassword || '');
    const mCohort = sanitizePdfText(input.moodleCohort || '-');

    // Kolom kiri: Username & Password (Courier Bold agar sangat jelas membedakan huruf/angka)
    const leftColX = marginX + 14;
    const midColX = marginX + 225;

    page.drawText('USERNAME MOODLE', {
      x: leftColX,
      y: credY + credH - 13,
      size: 7,
      font: fontSansBold,
      color: muted,
    });
    page.drawRectangle({
      x: leftColX,
      y: credY + credH - 34,
      width: 196,
      height: 18,
      color: white,
      borderColor: borderColor,
      borderWidth: 0.7,
    });
    page.drawText(mUser.slice(0, 26), {
      x: leftColX + 6,
      y: credY + credH - 28.5,
      size: 9.8,
      font: fontMonoBold,
      color: navy,
    });

    page.drawText('PASSWORD MOODLE', {
      x: midColX,
      y: credY + credH - 13,
      size: 7,
      font: fontSansBold,
      color: muted,
    });
    page.drawRectangle({
      x: midColX,
      y: credY + credH - 34,
      width: 146,
      height: 18,
      color: white,
      borderColor: rgb(0.1, 0.52, 0.34),
      borderWidth: 0.8,
    });
    page.drawText(mPass.slice(0, 20), {
      x: midColX + 6,
      y: credY + credH - 28.5,
      size: 10.5,
      font: fontMonoBold,
      color: rgb(0.04, 0.42, 0.24),
    });

    // Baris bawah kiri: Cohort + Catatan singkat
    page.drawText(`Cohort / Kategori Moodle : ${mCohort}`, {
      x: leftColX,
      y: credY + 22,
      size: 8,
      font: fontSansBold,
      color: navySoft,
    });
    page.drawText(
      'Login di aplikasi EXAM DOSMAN dengan ketik akun di atas atau pindai QR di samping. Rahasiakan password.',
      {
        x: leftColX,
        y: credY + 9,
        size: 7.1,
        font: fontSansItalic,
        color: slate,
      }
    );

    // Kanan dalam kotak: QR Code Login EXAM DOSMAN (format resmi DOSMAN_LOGIN:user:pass:name)
    const loginQrPayload = `DOSMAN_LOGIN:${mUser}:${mPass}:${sanitizePdfText(input.fullName)}`;
    const loginQrBuf = await QRCode.toBuffer(loginQrPayload, {
      type: 'png',
      width: 240,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    });
    const loginQrImg = await pdfDoc.embedPng(loginQrBuf);
    const lqrSize = 52;
    const lqrX = marginX + contentW - lqrSize - 16;
    const lqrY = credY + 15;
    page.drawRectangle({
      x: lqrX - 2,
      y: lqrY - 2,
      width: lqrSize + 4,
      height: lqrSize + 4,
      color: white,
      borderColor: borderColor,
      borderWidth: 0.6,
    });
    page.drawImage(loginQrImg, { x: lqrX, y: lqrY, width: lqrSize, height: lqrSize });
    drawCenteredText(
      'SCAN LOGIN CBT',
      credY + 5,
      6.2,
      fontSansBold,
      navy,
      lqrX + lqrSize / 2
    );

    nextY = credY - 10;
  }

  // 7. SEKSI KETENTUAN & PETUNJUK PELAKSANAAN
  const secRoman = toRoman(sectionNum);
  nextY = drawSectionBar(`${secRoman}. INFORMASI PELAKSANAAN & KETENTUAN PESERTA`, nextY) - 6;

  const infoItems = [
    `Lokasi Pelaksanaan: ${input.venue || 'SMA Negeri 1 Gianyar, Jl. Ratna Tegal Tugu, Gianyar'}${
      input.eventDateText ? `  |  Jadwal: ${input.eventDateText}` : ''
    }.`,
    'Kartu Tanda Peserta ini wajib dicetak dan dibawa saat registrasi ulang serta selama perlombaan berlangsung.',
    'Peserta mengenakan seragam sekolah asal yang rapi, hadir minimal 30 menit sebelum lomba, dan membawa kartu pelajar asli.',
    'Keaslian kartu, status verifikasi terbaru, dan unduhan E-Sertifikat resmi dapat diakses melalui QR Code verifikasi di bawah ini.',
  ];

  // Kotak latar halus untuk daftar ketentuan
  const ruleLinesAll: Array<{ num: string; lines: string[] }> = infoItems.map((txt, idx) => ({
    num: `${idx + 1}.`,
    lines: wrapTextToWidth(txt, fontSans, 8.1, contentW - 36),
  }));
  const totalRuleLines = ruleLinesAll.reduce((acc, it) => acc + it.lines.length, 0);
  const rulesBoxH = totalRuleLines * 10.6 + infoItems.length * 2.5 + 10;
  const rulesBoxY = nextY - rulesBoxH;

  page.drawRectangle({
    x: marginX,
    y: rulesBoxY,
    width: contentW,
    height: rulesBoxH,
    color: zebraBg,
    borderColor: borderColor,
    borderWidth: 0.7,
  });

  let ry = nextY - 11.5;
  for (const item of ruleLinesAll) {
    page.drawText(item.num, {
      x: marginX + 10,
      y: ry,
      size: 8.1,
      font: fontSansBold,
      color: navy,
    });
    for (let i = 0; i < item.lines.length; i++) {
      page.drawText(item.lines[i], {
        x: marginX + 24,
        y: ry - i * 10.6,
        size: 8.1,
        font: i === 0 && item.num === '1.' ? fontSansBold : fontSans,
        color: ink,
      });
    }
    ry -= item.lines.length * 10.6 + 2.5;
  }

  // 8. BLOK PENGESAHAN & VERIFIKASI QR CODE (2 Kolom Formal Seimbang)
  const footerBlockH = 100;
  const footerBlockY = Math.max(44, rulesBoxY - footerBlockH - 12);

  // Kolom Kiri: Kotak Verifikasi Digital & QR Code
  const qrCardW = 270;
  page.drawRectangle({
    x: marginX,
    y: footerBlockY,
    width: qrCardW,
    height: footerBlockH,
    color: tintBg,
    borderColor: borderColor,
    borderWidth: 0.8,
  });

  const qrBuf = await QRCode.toBuffer(input.lookupUrl, {
    type: 'png',
    width: 240,
    margin: 1,
    color: { dark: '#0f294a', light: '#ffffff' },
  });
  const qrImg = await pdfDoc.embedPng(qrBuf);
  const qrSize = 78;
  page.drawRectangle({
    x: marginX + 11,
    y: footerBlockY + (footerBlockH - qrSize) / 2 - 2,
    width: qrSize + 4,
    height: qrSize + 4,
    color: white,
    borderColor: borderColor,
    borderWidth: 0.6,
  });
  page.drawImage(qrImg, {
    x: marginX + 13,
    y: footerBlockY + (footerBlockH - qrSize) / 2,
    width: qrSize,
    height: qrSize,
  });

  const qrTextX = marginX + 108;
  const qrTextMaxW = qrCardW - 118;
  page.drawText('VERIFIKASI DIGITAL', {
    x: qrTextX,
    y: footerBlockY + footerBlockH - 22,
    size: 8.8,
    font: fontSansBold,
    color: navy,
  });
  const qrDescLines = wrapTextToWidth(
    'Pindai QR Code ini untuk memvalidasi keaslian kartu peserta, memeriksa status verifikasi, dan mengunduh E-Sertifikat.',
    fontSans,
    7.8,
    qrTextMaxW
  );
  qrDescLines.forEach((ln, idx) => {
    page.drawText(ln, {
      x: qrTextX,
      y: footerBlockY + footerBlockH - 36 - idx * 10.5,
      size: 7.8,
      font: fontSans,
      color: slate,
    });
  });
  page.drawText(`ID: ${sanitizePdfText(input.registrationNo)}`, {
    x: qrTextX,
    y: footerBlockY + 24,
    size: 7.6,
    font: fontSansBold,
    color: navySoft,
  });
  page.drawText(`NISN: ${sanitizePdfText(input.nisn)}`, {
    x: qrTextX,
    y: footerBlockY + 13,
    size: 7.6,
    font: fontSans,
    color: slate,
  });

  // Kolom Kanan: Kolom Pengesahan & Paraf Panitia Registrasi Ulang
  const sigCardX = marginX + qrCardW + 14;
  const sigCardW = contentW - qrCardW - 14;
  const sigCenterX = sigCardX + sigCardW / 2;
  const printDateStr = new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  page.drawRectangle({
    x: sigCardX,
    y: footerBlockY,
    width: sigCardW,
    height: footerBlockH,
    color: white,
    borderColor: borderColor,
    borderWidth: 0.8,
  });

  drawCenteredText(`Gianyar, ${printDateStr}`, footerBlockY + footerBlockH - 18, 8.5, fontSerif, ink, sigCenterX);
  drawCenteredText(
    `Panitia Pelaksana ${input.eventName}`.slice(0, 38),
    footerBlockY + footerBlockH - 31,
    8.5,
    fontSerifBold,
    navy,
    sigCenterX
  );
  drawCenteredText('SMA Negeri 1 Gianyar', footerBlockY + footerBlockH - 43, 8.2, fontSerif, slate, sigCenterX);

  if (input.status === 'verified') {
    const stampW = 138;
    const stampH = 20;
    page.drawRectangle({
      x: sigCenterX - stampW / 2,
      y: footerBlockY + 34,
      width: stampW,
      height: stampH,
      color: rgb(0.92, 0.98, 0.94),
      borderColor: rgb(0.08, 0.48, 0.28),
      borderWidth: 0.8,
    });
    drawCenteredText(
      'TERVERIFIKASI ELEKTRONIK',
      footerBlockY + 41,
      7.4,
      fontSansBold,
      rgb(0.05, 0.44, 0.25),
      sigCenterX
    );
  }

  // Garis paraf panitia registrasi ulang
  page.drawLine({
    start: { x: sigCardX + 30, y: footerBlockY + 23 },
    end: { x: sigCardX + sigCardW - 30, y: footerBlockY + 23 },
    thickness: 0.7,
    color: slate,
  });
  drawCenteredText(
    'Paraf Petugas Registrasi Ulang',
    footerBlockY + 11,
    7.4,
    fontSansItalic,
    muted,
    sigCenterX
  );

  // 9. FOOTER RESMI BAGIAN BAWAH
  const printTimeStr = new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date());
  drawCenteredText(
    `Dokumen resmi Portal Kegiatan SMA Negeri 1 Gianyar (sman1-gianyar.sch.id)  |  Dicetak pada ${printTimeStr}`,
    33,
    7.3,
    fontSansItalic,
    muted
  );

  return pdfDoc.save();
}
