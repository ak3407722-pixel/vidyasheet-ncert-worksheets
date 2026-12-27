import { toPng, toJpeg } from 'html-to-image';
import { jsPDF } from 'jspdf';
import JSZip from 'jszip';

function sanitizeFilename(name) {
  return (name || 'ncert-worksheet')
    .toLowerCase()
    .replace(/[^a-z0-9\u0900-\u097f]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || 'ncert-worksheet';
}

function triggerDownload(url, filename) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

const IMAGE_FILTER = (node) => {
  if (node?.classList?.contains('no-export') || node?.classList?.contains('no-print')) {
    return false;
  }
  return true;
};

/**
 * Render a single A4 page DOM node to a high-resolution data URL
 */
async function renderPageDataUrl(node, format = 'png') {
  const opts = {
    pixelRatio: 2.2,
    backgroundColor: '#ffffff',
    cacheBust: true,
    filter: IMAGE_FILTER,
    quality: 0.96,
  };
  return format === 'jpeg' ? toJpeg(node, opts) : toPng(node, opts);
}

/**
 * Export a specific single A4 page as PNG or JPG
 */
export async function exportSinglePageImage(node, title, pageIndex, format = 'png') {
  const ext = format === 'jpeg' ? 'jpg' : 'png';
  const dataUrl = await renderPageDataUrl(node, format);
  triggerDownload(dataUrl, `${sanitizeFilename(title)}-page-${pageIndex + 1}.${ext}`);
}

/**
 * Export all A4 pages as high-resolution PNG or JPG:
 * - If 1 page: downloads image directly
 * - If multiple pages: bundles every page cleanly into a ZIP archive
 */
export async function exportAllPagesImages(pageNodes, title, format = 'png', onProgress) {
  const nodes = Array.from(pageNodes).filter(Boolean);
  if (nodes.length === 0) throw new Error('No printable pages found to export.');

  const ext = format === 'jpeg' ? 'jpg' : 'png';
  const baseName = sanitizeFilename(title);

  if (nodes.length === 1) {
    onProgress?.(1, 1);
    const dataUrl = await renderPageDataUrl(nodes[0], format);
    triggerDownload(dataUrl, `${baseName}.${ext}`);
    return { count: 1, bundledZip: false };
  }

  const zip = new JSZip();
  for (let i = 0; i < nodes.length; i++) {
    onProgress?.(i + 1, nodes.length);
    const dataUrl = await renderPageDataUrl(nodes[i], format);
    const base64Data = dataUrl.split(',')[1];
    const label = nodes[i].dataset.pageLabel || `page-${i + 1}`;
    zip.file(`${baseName}-${String(i + 1).padStart(2, '0')}-${label}.${ext}`, base64Data, {
      base64: true,
    });
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const blobUrl = URL.createObjectURL(blob);
  triggerDownload(blobUrl, `${baseName}-all-${nodes.length}-pages-${ext}.zip`);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
  return { count: nodes.length, bundledZip: true };
}

/**
 * Export all A4 pages to a crisp multi-page A4 PDF (with Answer Key on its own page)
 */
export async function exportPagesToPdf(pageNodes, title, onProgress) {
  const nodes = Array.from(pageNodes).filter(Boolean);
  if (nodes.length === 0) throw new Error('No printable pages found to export.');

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = 210;
  const pageHeight = 297;

  for (let i = 0; i < nodes.length; i++) {
    onProgress?.(i + 1, nodes.length);
    const dataUrl = await renderPageDataUrl(nodes[i], 'png');
    if (i > 0) pdf.addPage('a4', 'portrait');

    const imgProps = pdf.getImageProperties(dataUrl);
    const ratio = imgProps.height / imgProps.width;
    const renderHeight = Math.min(pageHeight, pageWidth * ratio);
    pdf.addImage(dataUrl, 'PNG', 0, 0, pageWidth, renderHeight, undefined, 'FAST');
  }

  pdf.save(`${sanitizeFilename(title)}.pdf`);
  return { count: nodes.length };
}
