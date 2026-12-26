import { PDFDocument, rgb } from "pdf-lib";
import type { Color, PDFFont } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import fs from "node:fs";
import path from "node:path";
import { config } from "./config.js";
import { formatRub } from "./domain.js";
import type { OrderView } from "./types.js";

interface FontBytes {
  regular: Uint8Array;
  bold: Uint8Array;
}

let fontsCache: FontBytes | null = null;

function loadFontBytes(): FontBytes {
  if (fontsCache) return fontsCache;
  const regular = fs.readFileSync(path.join(config.fontsDir, "Inter_400Regular.ttf"));
  const bold = fs.readFileSync(path.join(config.fontsDir, "Inter_700Bold.ttf"));
  fontsCache = { regular, bold };
  return fontsCache;
}

const PAGE_W = 595.28; // A4
const PAGE_H = 841.89;
const MARGIN = 50;

const COLOR_DARK = rgb(0.11, 0.13, 0.17);
const COLOR_GRAY = rgb(0.42, 0.47, 0.52);
const COLOR_LIGHT = rgb(0.93, 0.94, 0.95);

// Колонки таблицы (суммарно = PAGE_W - 2*MARGIN = 495.28).
const COL = {
  num: { x: MARGIN, w: 24 },
  name: { x: MARGIN + 24, w: 150 },
  supplier: { x: MARGIN + 24 + 150, w: 115 },
  qty: { x: MARGIN + 24 + 150 + 115, w: 38 },
  unit: { x: MARGIN + 24 + 150 + 115 + 38, w: 28 },
  price: { x: MARGIN + 24 + 150 + 115 + 38 + 28, w: 70 },
  sum: { x: MARGIN + 24 + 150 + 115 + 38 + 28 + 70, w: 70 },
};

function wrap(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line === "" || font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [text];
}

interface Cell {
  text: string;
  col: { x: number; w: number };
  font: PDFFont;
  color: Color;
  align?: "left" | "right";
}

export async function generateInvoicePdf(order: OrderView): Promise<Buffer> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);

  const bytes = loadFontBytes();
  // subset отключён намеренно: Adobe Acrobat DC капризен к подмножествам
  // fontkit (глифы пропадают/ошибка шрифта), полный embed — максимально
  // совместимо. Размер PDF ~700 КБ — для счёта некритично.
  const regular = await doc.embedFont(bytes.regular);
  const bold = await doc.embedFont(bytes.bold);

  let page = doc.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN;

  const ensureSpace = (needed: number) => {
    if (y - needed < MARGIN) {
      page = doc.addPage([PAGE_W, PAGE_H]);
      y = PAGE_H - MARGIN;
    }
  };

  // Шапка продавца
  page.drawText("ООО «Торговая компания» · Учебный документ", {
    x: MARGIN,
    y,
    size: 9,
    font: regular,
    color: COLOR_GRAY,
  });
  y -= 20;

  page.drawText(`СЧЕТ НА ОПЛАТУ № ${order.invoice.number}`, {
    x: MARGIN,
    y,
    size: 19,
    font: bold,
    color: COLOR_DARK,
  });
  y -= 22;

  page.drawText("от 25 декабря 2026 г.", {
    x: MARGIN,
    y,
    size: 10,
    font: regular,
    color: COLOR_DARK,
  });
  y -= 26;

  // Реквизиты плательщика
  const payer = order.payer;
  const payerRows: Array<[string, string]> = [
    ["Плательщик", payer.name],
    ["ИНН / КПП", `${payer.inn} / ${payer.kpp}`],
    ["Адрес", payer.address],
    ["E-mail", payer.email],
  ];
  for (const [label, value] of payerRows) {
    page.drawText(label, { x: MARGIN, y, size: 9, font: bold, color: COLOR_GRAY });
    page.drawText(value, { x: MARGIN + 95, y, size: 9, font: regular, color: COLOR_DARK });
    y -= 14;
  }
  y -= 12;

  // Таблица позиций (только оценённые).
  const items = order.items.filter((it) => it.status === "matched");

  const headerY = y;
  page.drawRectangle({
    x: MARGIN,
    y: headerY - 14,
    width: PAGE_W - MARGIN * 2,
    height: 18,
    color: COLOR_LIGHT,
  });
  const headers: Array<{ text: string; col: { x: number; w: number }; align?: "left" | "right" }> = [
    { text: "№", col: COL.num, align: "left" },
    { text: "Наименование", col: COL.name, align: "left" },
    { text: "Поставщик / артикул", col: COL.supplier, align: "left" },
    { text: "Кол-во", col: COL.qty, align: "right" },
    { text: "Ед.", col: COL.unit, align: "left" },
    { text: "Цена", col: COL.price, align: "right" },
    { text: "Сумма", col: COL.sum, align: "right" },
  ];
  for (const h of headers) {
    const lw = bold.widthOfTextAtSize(h.text, 8);
    const lx = h.align === "right" ? h.col.x + h.col.w - lw : h.col.x;
    page.drawText(h.text, { x: lx, y: headerY - 2, size: 8, font: bold, color: COLOR_DARK });
  }
  y = headerY - 26;

  for (const it of items) {
    const nameLines = wrap(it.clientName, regular, 8.5, COL.name.w);
    const supplierText = it.supplierName ? `${it.supplierName} · ${it.supplierSku ?? ""}` : "—";
    const supplierLines = wrap(supplierText, regular, 8.5, COL.supplier.w);
    const maxLines = Math.max(nameLines.length, supplierLines.length, 1);
    const rowHeight = maxLines * 10 + 4;
    ensureSpace(rowHeight + 24);

    page.drawRectangle({
      x: MARGIN,
      y: y - rowHeight + 2,
      width: PAGE_W - MARGIN * 2,
      height: 0.6,
      color: COLOR_LIGHT,
    });

    const cells: Cell[] = [
      { text: String(it.positionNo), col: COL.num, font: regular, color: COLOR_DARK, align: "left" },
      { text: it.clientName, col: COL.name, font: regular, color: COLOR_DARK, align: "left" },
      { text: supplierText, col: COL.supplier, font: regular, color: COLOR_DARK, align: "left" },
      { text: String(it.quantity), col: COL.qty, font: regular, color: COLOR_DARK, align: "right" },
      { text: it.unit, col: COL.unit, font: regular, color: COLOR_DARK, align: "left" },
      { text: formatRub(it.unitPriceKopecks ?? 0), col: COL.price, font: regular, color: COLOR_DARK, align: "right" },
      { text: formatRub(it.lineTotalKopecks ?? 0), col: COL.sum, font: regular, color: COLOR_DARK, align: "right" },
    ];

    for (const cell of cells) {
      const lines = wrap(cell.text, cell.font, 8.5, cell.col.w);
      let ty = y - 9;
      for (const line of lines) {
        const lw = cell.font.widthOfTextAtSize(line, 8.5);
        const lx = cell.align === "right" ? cell.col.x + cell.col.w - lw : cell.col.x;
        page.drawText(line, { x: lx, y: ty, size: 8.5, font: cell.font, color: cell.color });
        ty -= 10;
      }
    }
    y -= rowHeight;
  }

  // Итог
  y -= 8;
  ensureSpace(40);
  page.drawRectangle({
    x: MARGIN,
    y: y - 16,
    width: PAGE_W - MARGIN * 2,
    height: 0.8,
    color: COLOR_DARK,
  });
  page.drawText("Итого:", { x: COL.price.x - 16, y: y - 2, size: 11, font: bold, color: COLOR_DARK });
  const totalText = formatRub(order.totalKopecks);
  const totalW = bold.widthOfTextAtSize(totalText, 11);
  page.drawText(totalText, {
    x: COL.sum.x + COL.sum.w - totalW,
    y: y - 2,
    size: 11,
    font: bold,
    color: COLOR_DARK,
  });
  y -= 34;

  // Пометки
  const notes: string[] = [order.invoice.note];
  if (!order.invoice.final) {
    notes.push("Предварительный счёт: итог может измениться после подбора оставшихся позиций.");
  }
  for (const note of notes) {
    ensureSpace(30);
    for (const line of wrap(note, regular, 9, PAGE_W - MARGIN * 2)) {
      page.drawText(line, { x: MARGIN, y, size: 9, font: regular, color: COLOR_GRAY });
      y -= 13;
    }
    y -= 6;
  }

  return Buffer.from(await doc.save());
}
