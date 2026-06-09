import PDFDocument from 'pdfkit';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, '../../uploads');

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

/**
 * Generate a judicial notification document (تبليغ)
 */
export async function generateNotificationPDF(fileData, reportData) {
  return new Promise((resolve, reject) => {
    const filename = `notification_${fileData.file_number.replace('/', '_')}_${Date.now()}.pdf`;
    const filePath = path.join(UPLOAD_DIR, filename);
    const stream = fs.createWriteStream(filePath);
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 50, bottom: 50, left: 50, right: 50 },
      info: {
        Title: `تبليغ - الملف رقم ${fileData.file_number}`,
        Author: 'مكتب المفوض القضائي',
        Subject: 'وثيقة تبليغ قضائي',
      },
    });

    doc.pipe(stream);

    // --- Header ---
    doc.fontSize(10).fillColor('#666')
      .text('المملكة المغربية', { align: 'center' })
      .text('وزارة العدل', { align: 'center' })
      .moveDown(0.5);

    // Title
    doc.fontSize(18).fillColor('#003366')
      .text('مكتب المفوض القضائي', { align: 'center' })
      .moveDown(0.3);

    // Decorative line
    doc.moveTo(50, doc.y)
      .lineTo(545, doc.y)
      .strokeColor('#003366')
      .stroke();
    doc.moveDown(1);

    // Document title
    doc.fontSize(16).fillColor('#000')
      .text('محضر تبليغ', { align: 'center' })
      .moveDown(0.5);

    doc.fontSize(10).fillColor('#333')
      .text(`الملف رقم: ${fileData.file_number}`, { align: 'center' })
      .moveDown(1.5);

    // --- Body ---
    const leftX = 50;
    const rightX = 350;
    const labelWidth = 100;
    const valueX = leftX + labelWidth + 10;

    const addField = (label, value) => {
      doc.fontSize(10).fillColor('#666')
        .text(label, leftX, doc.y, { width: labelWidth, continued: true })
        .fillColor('#000')
        .text(value || '________________', { width: 350 });
      doc.moveDown(0.6);
    };

    // Draw a light background box for the info section
    const infoStartY = doc.y;
    doc.rect(45, infoStartY - 5, 510, 140)
      .fillOpacity(0.03)
      .fillAndStroke('#003366', '#003366')
      .fillOpacity(1);

    doc.y = infoStartY + 5;

    addField('الطالب:', fileData.plaintiff_name);
    addField('المطلوب:', fileData.defendant_name);
    addField('الموضوع:', fileData.subject || '________');
    addField('المحكمة:', fileData.court_name || '________');
    addField('رقم القرار:', fileData.decision_number || '________');
    addField('تاريخ القرار:', fileData.decision_date || '________');

    doc.moveDown(1);

    // Address section
    doc.fontSize(11).fillColor('#003366')
      .text('عنوان التبليغ', { underline: true });
    doc.moveDown(0.5);

    doc.fontSize(10).fillColor('#000');
    // Address in a box
    const addrY = doc.y;
    doc.rect(50, addrY, 500, 35)
      .fillOpacity(0.05)
      .fillAndStroke('#003366', '#003366')
      .fillOpacity(1);
    doc.y = addrY + 8;

    doc.text(fileData.address || '________________', 55, doc.y, {
      width: 490,
      align: 'right',
      lineGap: 2,
    });
    doc.moveDown(2);

    // Report content
    if (reportData?.content) {
      doc.fontSize(11).fillColor('#003366')
        .text('مضمون المحضر', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor('#333');
      doc.text(reportData.content, {
        width: 500,
        align: 'right',
        lineGap: 3,
      });
      doc.moveDown(1.5);
    }

    // Signature section
    const signatureY = doc.y + 50;
    doc.moveDown(4);

    // Two-column signature layout
    const sigLeftX = 50;
    const sigRightX = 350;

    // Signature line left (المفوض القضائي)
    doc.moveTo(sigLeftX, signatureY)
      .lineTo(sigLeftX + 180, signatureY)
      .strokeColor('#999')
      .stroke();
    doc.fontSize(9).fillColor('#666')
      .text('المفوض القضائي', sigLeftX, signatureY + 5, { width: 180, align: 'center' });

    // Signature line right (الطالب/المستلم)
    doc.moveTo(sigRightX, signatureY)
      .lineTo(sigRightX + 180, signatureY)
      .strokeColor('#999')
      .stroke();
    doc.fontSize(9).fillColor('#666')
      .text('المستلم', sigRightX, signatureY + 5, { width: 180, align: 'center' });

    // Footer
    doc.moveDown(6);
    doc.moveTo(50, doc.y)
      .lineTo(545, doc.y)
      .strokeColor('#ddd')
      .stroke();
    doc.moveDown(0.5);

    doc.fontSize(8).fillColor('#999')
      .text(`تم إنشاء هذه الوثيقة بواسطة نظام مكتب المفوض القضائي | تاريخ الإنشاء: ${new Date().toLocaleDateString('ar-MA')}`, {
        align: 'center',
      });

    doc.end();

    stream.on('finish', () => {
      resolve({
        filename,
        filePath,
        pdfUrl: `/uploads/${filename}`,
        pageCount: doc.page,
      });
    });

    stream.on('error', reject);
  });
}

/**
 * Generate a seizure report document (محضر حجز)
 */
export async function generateSeizurePDF(fileData, reportData) {
  // Similar structure to notification but with seizure-specific content
  return generateNotificationPDF(fileData, reportData);
}

/**
 * Generate an invoice document (فاتورة)
 */
export async function generateInvoicePDF(accountingData, fileData) {
  return new Promise((resolve, reject) => {
    const filename = `invoice_${accountingData.invoice_number}_${Date.now()}.pdf`;
    const filePath = path.join(UPLOAD_DIR, filename);
    const stream = fs.createWriteStream(filePath);
    const doc = new PDFDocument({
      size: 'A4',
      margins: { top: 50, bottom: 50, left: 50, right: 50 },
    });

    doc.pipe(stream);

    // Header
    doc.fontSize(10).fillColor('#666')
      .text('المملكة المغربية', { align: 'center' })
      .moveDown(0.3);
    doc.fontSize(18).fillColor('#003366')
      .text('مكتب المفوض القضائي', { align: 'center' })
      .moveDown(0.3);

    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#003366').stroke();
    doc.moveDown(1);

    // Invoice title
    doc.fontSize(16).fillColor('#000')
      .text('فاتورة', { align: 'center' })
      .moveDown(0.3);
    doc.fontSize(10).fillColor('#666')
      .text(`رقم: ${accountingData.invoice_number}`, { align: 'center' })
      .moveDown(1.5);

    // Invoice details
    const addField = (label, value) => {
      doc.fontSize(10).fillColor('#666')
        .text(label, 50, doc.y, { width: 120, continued: true })
        .fillColor('#000')
        .text(value, { width: 380 });
      doc.moveDown(0.6);
    };

    addField('المبلغ:', `${accountingData.amount} DH`);
    addField('النوع:', accountingData.type);
    addField('الوصف:', accountingData.description);
    if (fileData) {
      addField('الملف:', fileData.file_number);
      addField('الطالب:', fileData.plaintiff_name);
      addField('المطلوب:', fileData.defendant_name);
    }

    doc.moveDown(1);

    // Total box
    doc.rect(350, doc.y, 200, 40).fillAndStroke('#003366', '#003366').fillOpacity(1);
    doc.fillColor('white').fontSize(14);
    doc.text(`المجموع: ${accountingData.amount} DH`, 355, doc.y - 30, {
      width: 190,
      align: 'center',
    });

    doc.fillColor('#000').fillOpacity(1);
    doc.moveDown(3);

    // Footer
    doc.moveTo(50, doc.y).lineTo(545, doc.y).strokeColor('#ddd').stroke();
    doc.moveDown(0.5);
    doc.fontSize(8).fillColor('#999')
      .text(`تاريخ الإنشاء: ${new Date().toLocaleDateString('ar-MA')}`, { align: 'center' });

    doc.end();

    stream.on('finish', () => {
      resolve({ filename, filePath, pdfUrl: `/uploads/${filename}`, pageCount: doc.page });
    });
    stream.on('error', reject);
  });
}
