import fs from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';

export interface AttendanceRowItem {
  registrationNo: string;
  nisn: string;
  fullName: string;
  teamName: string;
  roleNote: string; // e.g. "" | "Ketua Tim" | "Anggota Tim"
  schoolName: string;
  gradeLevel: string;
  status: string;
}

export interface AttendanceBranchSection {
  branchCode: string;
  branchName: string;
  branchLevel: string;
  participantType: 'individu' | 'tim' | string;
  rows: AttendanceRowItem[];
}

export interface AttendancePdfInput {
  eventName: string;
  eventYear: number;
  eventTagline?: string;
  eventDateText?: string;
  venue?: string;
  roomName?: string;
  documentTitle?: string;
  statusLabel: string;
  sections: AttendanceBranchSection[];
}

function sanitizePdfText(text: string): string {
  return String(text || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const clean = sanitizePdfText(text);
  if (!clean) return [];
  const words = clean.split(' ').filter(Boolean);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      // Potong kata super panjang agar tidak keluar kolom
      if (font.widthOfTextAtSize(word, fontSize) > maxWidth) {
        let chunk = '';
        for (const ch of word) {
          if (font.widthOfTextAtSize(chunk + ch, fontSize) <= maxWidth) {
            chunk += ch;
          } else {
            if (chunk) lines.push(chunk);
            chunk = ch;
          }
        }
        current = chunk;
      } else {
        current = word;
      }
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function embedSchoolKop(pdfDoc: PDFDocument): Promise<PDFImage | null> {
  const kopPath = path.join(process.cwd(), 'public', 'images', 'kop-surat-sman1-gianyar.png');
  try {
    const raw = await fs.readFile(kopPath);
    const pngBuf = await sharp(raw).png().toBuffer();
    return await pdfDoc.embedPng(pngBuf);
  } catch {
    return null;
  }
}

export async function generateAttendancePdf(input: AttendancePdfInput): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`${input.documentTitle || 'Daftar Hadir Peserta'} - ${input.eventName}`);
  pdfDoc.setAuthor('SMA Negeri 1 Gianyar (DOSMAN)');
  pdfDoc.setCreator('Portal Kegiatan SMA Negeri 1 Gianyar');

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const kopImg = await embedSchoolKop(pdfDoc);

  // A4 Portrait (pt)
  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN_X = 36;
  const MARGIN_TOP = 26;
  const MARGIN_BOTTOM = 38;
  const CONTENT_W = PAGE_W - MARGIN_X * 2; // ~523.28 pt

  // Warna formal institusi
  const navy = rgb(0.06, 0.14, 0.28);
  const slateDark = rgb(0.12, 0.16, 0.22);
  const slateMuted = rgb(0.4, 0.46, 0.54);
  const borderGray = rgb(0.72, 0.76, 0.82);
  const zebraBg = rgb(0.975, 0.982, 0.992);
  const headerBg = rgb(0.08, 0.17, 0.33);
  const gold = rgb(0.76, 0.58, 0.18);
  const infoBg = rgb(0.955, 0.972, 0.992);

  // Lebar kolom tabel (total = CONTENT_W ~ 523.28)
  const colNo = 28;
  const colReg = 114;
  const colName = 158;
  const colSchool = 113;
  const colSign = CONTENT_W - (colNo + colReg + colName + colSchool); // ~110.28

  const colX = {
    no: MARGIN_X,
    reg: MARGIN_X + colNo,
    name: MARGIN_X + colNo + colReg,
    school: MARGIN_X + colNo + colReg + colName,
    sign: MARGIN_X + colNo + colReg + colName + colSchool,
  };

  const docTitle = sanitizePdfText(input.documentTitle || 'DAFTAR HADIR PESERTA LOMBA').toUpperCase();
  const eventHeaderLine = sanitizePdfText(
    `${input.eventName} ${input.eventYear}${input.eventTagline ? ` — ${input.eventTagline}` : ''}`
  );
  const printedAt = new Date().toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const sections =
    input.sections.length > 0
      ? input.sections
      : [
          {
            branchCode: '-',
            branchName: 'Semua Cabang',
            branchLevel: '-',
            participantType: 'individu',
            rows: [],
          },
        ];

  const allPages: Array<{ page: PDFPage; sectionLabel: string }> = [];

  const drawTableHeader = (page: PDFPage, yTop: number): number => {
    const headerH = 24;
    page.drawRectangle({
      x: MARGIN_X,
      y: yTop - headerH,
      width: CONTENT_W,
      height: headerH,
      color: headerBg,
      borderColor: navy,
      borderWidth: 0.8,
    });

    // Garis pemisah vertikal header
    const vLines = [colX.reg, colX.name, colX.school, colX.sign];
    for (const vx of vLines) {
      page.drawLine({
        start: { x: vx, y: yTop },
        end: { x: vx, y: yTop - headerH },
        thickness: 0.6,
        color: rgb(0.28, 0.38, 0.54),
      });
    }

    const drawCenteredHeader = (label: string, x: number, w: number) => {
      const tw = fontBold.widthOfTextAtSize(label, 8.5);
      page.drawText(label, {
        x: x + (w - tw) / 2,
        y: yTop - 15.5,
        size: 8.5,
        font: fontBold,
        color: rgb(1, 1, 1),
      });
    };

    drawCenteredHeader('NO', colX.no, colNo);
    drawCenteredHeader('NO. PESERTA / NISN', colX.reg, colReg);
    drawCenteredHeader('NAMA PESERTA / TIM', colX.name, colName);
    drawCenteredHeader('ASAL SEKOLAH', colX.school, colSchool);
    drawCenteredHeader('TANDA TANGAN', colX.sign, colSign);

    return yTop - headerH;
  };

  const drawFirstPageHeader = (page: PDFPage, section: AttendanceBranchSection): number => {
    let y = PAGE_H - MARGIN_TOP;

    // Kop Surat resmi SMA Negeri 1 Gianyar
    if (kopImg) {
      const kopMaxW = CONTENT_W;
      const kopH = Math.min(82, (kopImg.height / kopImg.width) * kopMaxW);
      const kopW = (kopImg.width / kopImg.height) * kopH;
      page.drawImage(kopImg, {
        x: (PAGE_W - kopW) / 2,
        y: y - kopH,
        width: kopW,
        height: kopH,
      });
      y -= kopH + 6;
    } else {
      const fallback = 'SMA NEGERI 1 GIANYAR (DOSMAN)';
      const fw = fontBold.widthOfTextAtSize(fallback, 14);
      page.drawText(fallback, {
        x: (PAGE_W - fw) / 2,
        y: y - 16,
        size: 14,
        font: fontBold,
        color: navy,
      });
      y -= 28;
    }

    // Garis ganda elegan
    page.drawLine({
      start: { x: MARGIN_X, y },
      end: { x: PAGE_W - MARGIN_X, y },
      thickness: 1.5,
      color: navy,
    });
    page.drawLine({
      start: { x: MARGIN_X, y: y - 2.5 },
      end: { x: PAGE_W - MARGIN_X, y: y - 2.5 },
      thickness: 0.7,
      color: gold,
    });
    y -= 18;

    // Judul dokumen
    const titleW = fontBold.widthOfTextAtSize(docTitle, 13);
    page.drawText(docTitle, {
      x: (PAGE_W - titleW) / 2,
      y,
      size: 13,
      font: fontBold,
      color: navy,
    });
    y -= 13;

    const subLines = wrapText(eventHeaderLine, fontRegular, 9, CONTENT_W - 20);
    for (const line of subLines.slice(0, 2)) {
      const lw = fontRegular.widthOfTextAtSize(line, 9);
      page.drawText(line, {
        x: (PAGE_W - lw) / 2,
        y,
        size: 9,
        font: fontRegular,
        color: slateMuted,
      });
      y -= 11;
    }
    y -= 5;

    // Kotak Info Cabang & Ruangan
    const boxH = 44;
    page.drawRectangle({
      x: MARGIN_X,
      y: y - boxH,
      width: CONTENT_W,
      height: boxH,
      color: infoBg,
      borderColor: borderGray,
      borderWidth: 0.7,
    });

    const leftX = MARGIN_X + 10;
    const rightX = MARGIN_X + CONTENT_W * 0.54;
    const row1Y = y - 15;
    const row2Y = y - 31;

    const branchText = sanitizePdfText(
      `${section.branchName} (${section.branchCode})${section.branchLevel ? ` - ${section.branchLevel}` : ''}`
    );
    const dateText = sanitizePdfText(input.eventDateText || '..........................................');
    const roomText = sanitizePdfText(
      input.roomName || input.venue || '..........................................'
    );
    const countText = sanitizePdfText(
      `${section.rows.length} orang (${input.statusLabel})`
    );

    const drawMetaPair = (
      x: number,
      yPos: number,
      label: string,
      value: string,
      maxValW: number
    ) => {
      page.drawText(label, { x, y: yPos, size: 8, font: fontBold, color: navy });
      const valLines = wrapText(value, fontRegular, 8.2, maxValW);
      page.drawText(valLines[0] || '-', {
        x: x + 68,
        y: yPos,
        size: 8.2,
        font: fontRegular,
        color: slateDark,
      });
    };

    drawMetaPair(leftX, row1Y, 'Cabang Lomba :', branchText, CONTENT_W * 0.5 - 78);
    drawMetaPair(leftX, row2Y, 'Hari / Tanggal :', dateText, CONTENT_W * 0.5 - 78);
    drawMetaPair(rightX, row1Y, 'Ruang / Lokasi :', roomText, CONTENT_W * 0.44 - 78);
    drawMetaPair(rightX, row2Y, 'Jumlah Hadir  :', countText, CONTENT_W * 0.44 - 78);

    y -= boxH + 10;
    return drawTableHeader(page, y);
  };

  const drawContinuationHeader = (page: PDFPage, section: AttendanceBranchSection): number => {
    let y = PAGE_H - MARGIN_TOP - 8;
    const headText = sanitizePdfText(
      `${docTitle} — ${section.branchName} (${section.branchCode}) [Lanjutan]`
    );
    page.drawText(headText, {
      x: MARGIN_X,
      y,
      size: 9.5,
      font: fontBold,
      color: navy,
    });
    y -= 6;
    page.drawLine({
      start: { x: MARGIN_X, y },
      end: { x: PAGE_W - MARGIN_X, y },
      thickness: 0.8,
      color: gold,
    });
    y -= 8;
    return drawTableHeader(page, y);
  };

  for (const section of sections) {
    let page = pdfDoc.addPage([PAGE_W, PAGE_H]);
    const sectionLabel = sanitizePdfText(`${section.branchName} (${section.branchCode})`);
    allPages.push({ page, sectionLabel });
    let y = drawFirstPageHeader(page, section);

    if (section.rows.length === 0) {
      const emptyH = 36;
      page.drawRectangle({
        x: MARGIN_X,
        y: y - emptyH,
        width: CONTENT_W,
        height: emptyH,
        borderColor: borderGray,
        borderWidth: 0.7,
      });
      const msg = 'Belum ada peserta sesuai filter pada cabang lomba ini.';
      const mw = fontItalic.widthOfTextAtSize(msg, 9);
      page.drawText(msg, {
        x: MARGIN_X + (CONTENT_W - mw) / 2,
        y: y - 21,
        size: 9,
        font: fontItalic,
        color: slateMuted,
      });
      y -= emptyH;
    } else {
      section.rows.forEach((row, idx) => {
        const rowNum = idx + 1;

        const namePrimary = sanitizePdfText(row.fullName);
        const nameSubParts: string[] = [];
        if (row.teamName) nameSubParts.push(`Tim: ${row.teamName}`);
        if (row.roleNote) nameSubParts.push(row.roleNote);
        const nameSub = sanitizePdfText(nameSubParts.join(' • '));

        const nameLines = wrapText(namePrimary, fontBold, 8.3, colName - 10).slice(0, 2);
        const subLines = nameSub
          ? wrapText(nameSub, fontItalic, 7.2, colName - 10).slice(0, 1)
          : [];
        const schoolLines = wrapText(
          `${row.schoolName || '-'}${row.gradeLevel ? ` (${row.gradeLevel})` : ''}`,
          fontRegular,
          7.8,
          colSchool - 10
        ).slice(0, 2);

        const contentLines = Math.max(2, nameLines.length + subLines.length, schoolLines.length);
        const rowH = Math.max(28, contentLines * 10.5 + 9);

        if (y - rowH < MARGIN_BOTTOM + 22) {
          page = pdfDoc.addPage([PAGE_W, PAGE_H]);
          allPages.push({ page, sectionLabel });
          y = drawContinuationHeader(page, section);
        }

        // Latar zebra ringan
        if (idx % 2 === 1) {
          page.drawRectangle({
            x: MARGIN_X,
            y: y - rowH,
            width: CONTENT_W,
            height: rowH,
            color: zebraBg,
          });
        }

        // Border baris + garis vertikal
        page.drawRectangle({
          x: MARGIN_X,
          y: y - rowH,
          width: CONTENT_W,
          height: rowH,
          borderColor: borderGray,
          borderWidth: 0.6,
        });
        for (const vx of [colX.reg, colX.name, colX.school, colX.sign]) {
          page.drawLine({
            start: { x: vx, y },
            end: { x: vx, y: y - rowH },
            thickness: 0.55,
            color: borderGray,
          });
        }

        // Kolom No
        const noStr = String(rowNum);
        const noW = fontBold.widthOfTextAtSize(noStr, 8.5);
        page.drawText(noStr, {
          x: colX.no + (colNo - noW) / 2,
          y: y - rowH / 2 - 3,
          size: 8.5,
          font: fontBold,
          color: slateDark,
        });

        // Kolom No Peserta & NISN
        const regNoText = sanitizePdfText(row.registrationNo);
        page.drawText(regNoText.slice(0, 22), {
          x: colX.reg + 5,
          y: y - 12,
          size: 7.7,
          font: fontBold,
          color: navy,
        });
        page.drawText(`NISN: ${sanitizePdfText(row.nisn)}`, {
          x: colX.reg + 5,
          y: y - 22.5,
          size: 7.3,
          font: fontRegular,
          color: slateMuted,
        });

        // Kolom Nama Peserta & Tim
        let ny = y - 11.5;
        for (const nl of nameLines) {
          page.drawText(nl, {
            x: colX.name + 5,
            y: ny,
            size: 8.3,
            font: fontBold,
            color: slateDark,
          });
          ny -= 10;
        }
        for (const sl of subLines) {
          page.drawText(sl, {
            x: colX.name + 5,
            y: ny,
            size: 7.2,
            font: fontItalic,
            color: slateMuted,
          });
          ny -= 9;
        }

        // Kolom Asal Sekolah
        let sy = y - 12;
        for (const scl of schoolLines) {
          page.drawText(scl, {
            x: colX.school + 5,
            y: sy,
            size: 7.8,
            font: fontRegular,
            color: slateDark,
          });
          sy -= 10;
        }

        // Kolom Tanda Tangan zig-zag klasik (ganjil di kiri, genap di kanan)
        const sigLabel = `${rowNum}.`;
        const isOdd = rowNum % 2 === 1;
        const sigX = isOdd ? colX.sign + 6 : colX.sign + colSign / 2 + 2;
        const sigEndX = isOdd ? colX.sign + colSign / 2 - 4 : colX.sign + colSign - 6;
        const sigBaselineY = y - rowH + 8;

        page.drawText(sigLabel, {
          x: sigX,
          y: sigBaselineY,
          size: 7.5,
          font: fontRegular,
          color: slateMuted,
        });
        page.drawLine({
          start: { x: sigX + fontRegular.widthOfTextAtSize(sigLabel, 7.5) + 3, y: sigBaselineY },
          end: { x: sigEndX, y: sigBaselineY },
          thickness: 0.45,
          color: borderGray,
          dashArray: [2, 2],
        });

        y -= rowH;
      });
    }

    // Ringkasan kehadiran + Blok Tanda Tangan Panitia di akhir tiap cabang
    const signBlockH = 98;
    if (y - signBlockH < MARGIN_BOTTOM + 8) {
      page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      allPages.push({ page, sectionLabel });
      y = PAGE_H - MARGIN_TOP - 18;
    }

    y -= 16;
    page.drawText(
      `Rekap Kehadiran:  Hadir = ______ orang    |    Tidak Hadir = ______ orang    |    Total Terdaftar = ${section.rows.length} orang`,
      {
        x: MARGIN_X,
        y,
        size: 8.2,
        font: fontBold,
        color: navy,
      }
    );

    y -= 20;
    const leftSigX = MARGIN_X + 20;
    const rightSigX = PAGE_W - MARGIN_X - 185;

    page.drawText('Mengetahui,', { x: leftSigX, y, size: 8.5, font: fontRegular, color: slateDark });
    page.drawText('Koordinator Cabang / Panitia', {
      x: leftSigX,
      y: y - 11,
      size: 8.5,
      font: fontBold,
      color: slateDark,
    });

    const datePlace = sanitizePdfText(
      `Gianyar, ${input.eventDateText || '.......................................'}`
    );
    page.drawText(datePlace, { x: rightSigX, y, size: 8.5, font: fontRegular, color: slateDark });
    page.drawText('Pengawas / Petugas Registrasi', {
      x: rightSigX,
      y: y - 11,
      size: 8.5,
      font: fontBold,
      color: slateDark,
    });

    const lineY = y - 54;
    page.drawText('( ................................................. )', {
      x: leftSigX - 4,
      y: lineY,
      size: 8.2,
      font: fontRegular,
      color: slateMuted,
    });
    page.drawText('( ................................................. )', {
      x: rightSigX - 4,
      y: lineY,
      size: 8.2,
      font: fontRegular,
      color: slateMuted,
    });
  }

  // Footer nomor halaman di semua halaman
  const totalPages = allPages.length;
  allPages.forEach(({ page, sectionLabel }, idx) => {
    const footerY = 18;
    page.drawLine({
      start: { x: MARGIN_X, y: footerY + 10 },
      end: { x: PAGE_W - MARGIN_X, y: footerY + 10 },
      thickness: 0.5,
      color: borderGray,
    });
    const leftText = sanitizePdfText(
      `${input.eventName} ${input.eventYear} • ${sectionLabel} • Dicetak ${printedAt}`
    );
    page.drawText(leftText, {
      x: MARGIN_X,
      y: footerY,
      size: 7.2,
      font: fontRegular,
      color: slateMuted,
    });
    const pageNumText = `Halaman ${idx + 1} dari ${totalPages}`;
    const pnw = fontBold.widthOfTextAtSize(pageNumText, 7.5);
    page.drawText(pageNumText, {
      x: PAGE_W - MARGIN_X - pnw,
      y: footerY,
      size: 7.5,
      font: fontBold,
      color: navy,
    });
  });

  return pdfDoc.save();
}
